const arduinoModel = require('../models/arduinoModel');
const logModel = require('../models/logModel');

let lastStatus = {
  sensorValue: 0,
  isRaining: false,
  servoPosition: 0,
  lastUpdate: new Date().toISOString()
};

const updateStatus = (data) => {
  if (data.sensorValue !== undefined) {
    lastStatus.sensorValue = data.sensorValue;
  }

  if (data.isRaining !== undefined) {
    lastStatus.isRaining = data.isRaining;
    lastStatus.servoPosition = data.isRaining ? 0 : 90;
    logModel.salvarEvento(data.isRaining ? 'Chuva detectada - Fechar varal' : 'Chuva cessou - Abrir varal');
  }

  lastStatus.lastUpdate = new Date().toISOString();
  return lastStatus;
};

arduinoModel.on('update', (data) => {
  updateStatus(data);
});

const getStatus = (req, res) => {
  res.json(lastStatus);
};

const manualControl = async (req, res) => {
  const { position } = req.body;

  if (position !== 0 && position !== 90) {
    return res.status(400).json({ success: false, message: 'Posição inválida. Use 0 ou 90.' });
  }

  try {
    await arduinoModel.sendCommand(`MANUAL:${position}`);
    
    lastStatus.servoPosition = position;
    lastStatus.isRaining = position === 0;
    lastStatus.lastUpdate = new Date().toISOString();
    
    await logModel.salvarEvento(position === 90 ? 'Varal aberto manualmente' : 'Varal fechado manualmente');
    
    arduinoModel.emit('update', lastStatus);
    
    res.json({ 
      success: true, 
      message: 'Comando enviado com sucesso.',
      status: lastStatus
    });
    
    setTimeout(() => {
      arduinoModel.requestStatus();
    }, 1000);
    
  } catch (err) {
    console.error('Erro no controle manual:', err);
    res.status(500).json({ 
      success: false, 
      message: 'Erro ao enviar comando',
      error: err.message 
    });
  }
};

const streamData = (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const sendUpdate = () => {
    res.write(`data: ${JSON.stringify(lastStatus)}\n\n`);
  };

  sendUpdate();

  const updateListener = () => {
    try {
      sendUpdate();
    } catch (e) {
      console.error('Erro no SSE:', e);
      arduinoModel.off('update', updateListener);
    }
  };

  arduinoModel.on('update', updateListener);

  req.on('close', () => {
    arduinoModel.off('update', updateListener);
    console.log('Conexão SSE fechada');
  });
};

const listarLogs = async (req, res) => {
  try {
    const logs = await logModel.buscarLogs();
    res.json(logs);
  } catch (err) {
    console.error('Erro ao buscar logs:', err);
    res.status(500).json({ 
      error: 'Erro ao buscar logs',
      details: err.message 
    });
  }
};

module.exports = {
  getStatus,
  manualControl,
  streamData,
  listarLogs,
  updateStatus 
};