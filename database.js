const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, 'data', 'denuncias.db');

// Garante que a pasta data existe
if (!fs.existsSync(path.join(__dirname, 'data'))) {
  fs.mkdirSync(path.join(__dirname, 'data'), { recursive: true });
}

let db;

function getDatabase() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

function initializeDatabase() {
  const db = getDatabase();

  // Cria tabela de denúncias
  db.exec(`
    CREATE TABLE IF NOT EXISTS denuncias (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      codigo TEXT UNIQUE NOT NULL,
      categoria TEXT NOT NULL,
      bairro TEXT NOT NULL,
      descricao TEXT NOT NULL,
      data_ocorrido TEXT NOT NULL,
      arquivo_mime TEXT,
      status TEXT NOT NULL DEFAULT 'Recebida',
      resposta_admin TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Cria tabela de admin
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL
    )
  `);

  // Cria tabela de rate limiting (simplificado - rastreia por IP)
  db.exec(`
    CREATE TABLE IF NOT EXISTS rate_limits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ip_address TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Índices para performance
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_denuncias_codigo ON denuncias(codigo);
    CREATE INDEX IF NOT EXISTS idx_denuncias_status ON denuncias(status);
    CREATE INDEX IF NOT EXISTS idx_denuncias_categoria ON denuncias(categoria);
    CREATE INDEX IF NOT EXISTS idx_denuncias_created_at ON denuncias(created_at);
    CREATE INDEX IF NOT EXISTS idx_rate_limits_ip ON rate_limits(ip_address);
    CREATE INDEX IF NOT EXISTS idx_rate_limits_created_at ON rate_limits(created_at);
  `);

  // Cria admin padrão se não existir
  const adminExists = db.prepare('SELECT id FROM admin WHERE username = ?').get('admin');
  if (!adminExists) {
    const hash = bcrypt.hashSync('Juazeiro@2024', 10);
    db.prepare('INSERT INTO admin (username, password_hash) VALUES (?, ?)').run('admin', hash);
    console.log('✓ Admin padrão criado: admin / Juazeiro@2024');
  }

  console.log('✓ Banco de dados inicializado com sucesso!');
  return db;
}

// Executa init se chamado diretamente
if (require.main === module) {
  initializeDatabase();
  process.exit(0);
}

module.exports = { getDatabase, initializeDatabase };