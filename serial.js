const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');
const EventEmitter = require('events');

const ARDUINO_PORT = '/dev/ttyACM0';
const BAUD_RATE = 9600;

class Arduino extends EventEmitter {
  constructor() {
    super();

    this.port = new SerialPort({
      path: ARDUINO_PORT,
      baudRate: BAUD_RATE
    });

    this.parser = this.port.pipe(new ReadlineParser({ delimiter: '\n' }));

    this.port.on('open', () => {
      console.log('Conexão com Arduino estabelecida');
    });

    this.port.on('error', (err) => {
      console.error('Erro na porta serial:', err);
    });

    this.parser.on('data', (data) => {
      console.log('Dados recebidos:', data);
      this.processData(data);
    });
  }

  processData(data) {
    const result = {
      rawData: data.trim(),
      timestamp: new Date()
    };

    const sensorMatch = data.match(/Valor sensor: (\d+)/);
    if (sensorMatch) {
      result.sensorValue = parseInt(sensorMatch[1]);
    }

    if (data.includes('Chuva detectada')) {
      result.isRaining = true;
    } else if (data.includes('Chuva cessou')) {
      result.isRaining = false;
    }

    this.emit('update', result);
  }

  sendCommand(command) {
    return new Promise((resolve, reject) => {
      if (!this.port || !this.port.isOpen) {
        return reject(new Error('Porta serial não disponível'));
      }

      this.port.write(command + '\n', (err) => {
        if (err) {
          console.error('Erro ao enviar comando:', err);
          reject(err);
        } else {
          console.log('Comando enviado:', command);
          resolve();
        }
      });
    });
  }
}

const arduino = new Arduino();

module.exports = arduino;
