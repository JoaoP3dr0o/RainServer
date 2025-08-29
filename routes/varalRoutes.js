const { app } = require('../api');
const varalController = require('../controllers/varalController');

app.get('/api/status', varalController.getStatus);
app.post('/api/manual-control', varalController.manualControl);
app.get('/api/stream', varalController.streamData);
app.get('/api/logs', varalController.listarLogs);

module.exports = app;
