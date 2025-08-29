const chuvaEl = document.getElementById('chuva');
const sensorEl = document.getElementById('sensor');
const servoEl = document.getElementById('servo');
const updateEl = document.getElementById('update');
const logsEl = document.getElementById('logs');

function atualizarLogs() {
  fetch('/api/logs')
    .then(res => res.json())
    .then(data => {
      logsEl.innerHTML = '';
      data.forEach(log => {
        const li = document.createElement('li');
        li.textContent = `${new Date(log.timestamp).toLocaleString()} - ${log.evento}`;
        logsEl.appendChild(li);
      });
    })
    .catch(err => {
      logsEl.innerHTML = '<li>Erro ao carregar logs</li>';
    });
}

function controlarVaral(posicao) {
  fetch('/api/manual-control', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ position: posicao })
  })
  .then(res => res.json())
  .then(data => {
    alert(data.message);
    atualizarLogs();
  })
  .catch(() => {
    alert('Erro ao enviar comando');
  });
}

function atualizarStatus(dados) {
  chuvaEl.textContent = dados.isRaining ? 'Sim' : 'Não';
  sensorEl.textContent = dados.sensorValue;
  servoEl.textContent = dados.servoPosition === 90 ? 'Fechado' : 'Aberto';
  updateEl.textContent = new Date(dados.lastUpdate).toLocaleString();
}

const eventSource = new EventSource('/api/stream');
eventSource.onmessage = function(event) {
  const dados = JSON.parse(event.data);
  atualizarStatus(dados);
};

eventSource.onerror = function() {
  console.error('Erro na conexão SSE');
};

atualizarLogs();
