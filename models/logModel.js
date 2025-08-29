const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, '../database/varal.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Erro ao conectar no banco SQLite:', err.message);
  } else {
    console.log('Conectado ao banco SQLite');
    db.run("PRAGMA timezone = 'America/Sao_Paulo'");
  }
});

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    evento TEXT NOT NULL,
    timestamp DATETIME DEFAULT (strftime('%Y-%m-%d %H:%M:%S', 'now', 'localtime'))
  )`);
});

function salvarEvento(evento) {
  return new Promise((resolve, reject) => {
    const sql = `INSERT INTO logs (evento) VALUES (?)`;
    db.run(sql, [evento], function (err) {
      if (err) {
        reject(err);
      } else {
        resolve(this.lastID);
      }
    });
  });
}

function buscarLogs() {
  return new Promise((resolve, reject) => {
    const sql = `SELECT 
                  id, 
                  evento, 
                  strftime('%Y-%m-%d %H:%M:%S', timestamp) as timestamp 
                FROM logs 
                ORDER BY timestamp DESC 
                LIMIT 50`;
    db.all(sql, [], (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows.map(log => ({
          ...log,
          timestamp: new Date(log.timestamp + 'Z').toISOString() 
        })));
      }
    });
  });
}

module.exports = {
  salvarEvento,
  buscarLogs
};