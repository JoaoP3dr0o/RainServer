const express = require('express');
const cors = require('cors');
const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');

const app = express();
const PORT = 3000;
const ARDUINO_PORT = '/dev/ttyACM1'; 

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

let arduinoPort;
let parser;

try {
  arduinoPort = new SerialPort({  
    path: ARDUINO_PORT,
    baudRate: 9600
  });

  parser = arduinoPort.pipe(new ReadlineParser({ delimiter: '\n' }));

  arduinoPort.on('open', () => {
    console.log('Conexão com Arduino estabelecida');
  });

  arduinoPort.on('error', (err) => {
    console.error('Erro na porta serial:', err);
  });
} catch (err) {
  console.error('Erro ao conectar na porta serial:', err);
}

module.exports = { app, arduinoPort, parser };

// Rotas
require('./routes/varalRoutes');

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
