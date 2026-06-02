require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { initializeDatabase } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Inicializa banco de dados ────────────────────────────────────────────
initializeDatabase();

// ─── Middlewares ────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Servir arquivos estáticos da pasta public
app.use(express.static(path.join(__dirname, 'public')));

// Rate limiter global: máximo 100 requisições por IP a cada 15 minutos
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'Muitas requisições. Tente novamente mais tarde.' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(globalLimiter);

// Rate limiter específico para criação de denúncias: máximo 5 por hora por IP
const denunciaLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: { error: 'Limite de 5 denúncias por hora atingido. Tente novamente mais tarde.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// ─── Rotas da API ───────────────────────────────────────────────────────────
const denunciasRouter = require('./routes/denuncias');
const adminRouter = require('./routes/admin');

app.use('/api/denuncias', denunciaLimiter, denunciasRouter);
app.use('/api/admin', adminRouter);

// ─── Fallback para SPA ─────────────────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ─── Iniciar servidor ──────────────────────────────────────────────────────
app.listen(PORT, '0.0.0.0', () => {
  console.log(`
╔══════════════════════════════════════════════════════╗
║            Denúncia Juazeiro - Portal                ║
║              de Denúncias Anônimas                   ║
╠══════════════════════════════════════════════════════╣
║  Servidor rodando: http://localhost:${PORT}                ║
║                                                      ║
║  Acesse:                                             ║
║  → Página inicial:  http://localhost:${PORT}         ║
║  → Admin:           http://localhost:${PORT}/admin-login.html  ║
║                                                      ║
║  Admin padrão: admin / Juazeiro@2024                 ║
╚══════════════════════════════════════════════════════╝
  `);
});