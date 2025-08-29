const { arduinoPort, parser } = require('../api');
const EventEmitter = require('events');

class ArduinoModel extends EventEmitter {
  constructor() {
    super();
    if (parser) {
      this.setupListeners();
    }
  }

  setupListeners() {
    parser.on('data', (data) => {
      console.log('Recebido:', data.trim());
      
      try {
        const parsed = this.parseData(data.trim());
        if (parsed) {
          this.emit('update', parsed);
        }
      } catch (e) {
        console.error('Erro ao processar dados:', e);
      }
    });
  }

  parseData(data) {
    const result = { raw: data, timestamp: new Date().toISOString() };

    // Extrai valor do sensor
    const sensorMatch = data.match(/Valor sensor: (\d+)/);
    if (sensorMatch) {
      result.sensorValue = parseInt(sensorMatch[1]);
    }

    // Detecta estado de chuva
    if (data.includes('Chuva detectada')) {
      result.isRaining = true;
    } else if (data.includes('Chuva cessou')) {
      result.isRaining = false;
    }

    // Detecta posição do servo
    const servoMatch = data.match(/Posição servo: (\d+)/);
    if (servoMatch) {
      result.servoPosition = parseInt(servoMatch[1]);
    }

    // Detecta comandos manuais
    const manualMatch = data.match(/Manual: (\d+)/);
    if (manualMatch) {
      result.servoPosition = parseInt(manualMatch[1]);
      result.isRaining = result.servoPosition === 90;
    }

    return Object.keys(result).length > 2 ? result : null;
  }

  sendCommand(cmd) {
    return new Promise((resolve, reject) => {
      if (!arduinoPort || !arduinoPort.isOpen) {
        return reject(new Error('Porta serial não está disponível'));
      }

      console.log('Enviando comando:', cmd);
      
      arduinoPort.write(cmd + '\n', (err) => {
        if (err) {
          console.error('Erro ao enviar comando:', err);
          reject(err);
        } else {
          //console.log('Comando enviado com sucesso');
          resolve();
          
          // Solicita confirmação do Arduino
          setTimeout(() => {
            this.requestStatus();
          }, 300);
        }
      });
    });
  }

  requestStatus() {
    if (arduinoPort && arduinoPort.isOpen) {
      arduinoPort.write('GET_STATUS\n');
      console.log('Solicitando status do Arduino...');
    }
  }
}

module.exports = new ArduinoModel();