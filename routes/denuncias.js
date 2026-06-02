const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { getDatabase } = require('../database');

// Configuração do multer para upload de arquivos
const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const name = crypto.randomBytes(16).toString('hex') + ext;
    cb(null, name);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/webm'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Tipo de arquivo não permitido. Apenas imagens (JPEG, PNG, GIF, WebP) e vídeos (MP4, WebM).'));
    }
  }
});

// Gera código único de 8 dígitos alfanumérico
function gerarCodigo() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let codigo;
  const db = getDatabase();
  let tentativas = 0;

  do {
    codigo = '';
    for (let i = 0; i < 8; i++) {
      codigo += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    tentativas++;
    const exists = db.prepare('SELECT id FROM denuncias WHERE codigo = ?').get(codigo);
    if (!exists) break;
  } while (tentativas < 100);

  return codigo;
}

// POST /api/denuncias - Criar uma nova denúncia
router.post('/', (req, res) => {
  try {
    const { categoria, bairro, descricao, data_ocorrido } = req.body;

    // Validação dos campos obrigatórios
    if (!categoria || !bairro || !descricao || !data_ocorrido) {
      return res.status(400).json({ error: 'Todos os campos obrigatórios devem ser preenchidos.' });
    }

    if (descricao.length < 20) {
      return res.status(400).json({ error: 'A descrição deve ter pelo menos 20 caracteres.' });
    }

    if (descricao.length > 5000) {
      return res.status(400).json({ error: 'A descrição deve ter no máximo 5000 caracteres.' });
    }

    const codigo = gerarCodigo();
    const db = getDatabase();

    const stmt = db.prepare(`
      INSERT INTO denuncias (codigo, categoria, bairro, descricao, data_ocorrido, status)
      VALUES (?, ?, ?, ?, ?, 'Recebida')
    `);

    stmt.run(codigo, categoria.trim(), bairro.trim(), descricao.trim(), data_ocorrido);

    res.status(201).json({
      success: true,
      message: 'Denúncia registrada com sucesso!',
      codigo,
      status: 'Recebida'
    });

  } catch (error) {
    console.error('Erro ao criar denúncia:', error);
    res.status(500).json({ error: 'Erro interno ao processar a denúncia.' });
  }
});

// POST /api/denuncias/com-arquivo - Criar denúncia com upload de arquivo
router.post('/com-arquivo', upload.single('arquivo'), (req, res) => {
  try {
    const { categoria, bairro, descricao, data_ocorrido } = req.body;

    if (!categoria || !bairro || !descricao || !data_ocorrido) {
      // Remove arquivo se houve erro nos campos
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'Todos os campos obrigatórios devem ser preenchidos.' });
    }

    if (descricao.length < 20) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'A descrição deve ter pelo menos 20 caracteres.' });
    }

    const codigo = gerarCodigo();
    const db = getDatabase();

    const arquivoMime = req.file ? req.file.mimetype : null;

    const stmt = db.prepare(`
      INSERT INTO denuncias (codigo, categoria, bairro, descricao, data_ocorrido, arquivo_mime, status)
      VALUES (?, ?, ?, ?, ?, ?, 'Recebida')
    `);

    stmt.run(codigo, categoria.trim(), bairro.trim(), descricao.trim(), data_ocorrido, arquivoMime);

    res.status(201).json({
      success: true,
      message: 'Denúncia registrada com sucesso!',
      codigo,
      status: 'Recebida'
    });

  } catch (error) {
    console.error('Erro ao criar denúncia:', error);
    res.status(500).json({ error: 'Erro interno ao processar a denúncia.' });
  }
});

// GET /api/denuncias/acompanhar/:codigo - Acompanhar denúncia pelo código
router.get('/acompanhar/:codigo', (req, res) => {
  try {
    const { codigo } = req.params;
    const db = getDatabase();

    const denuncia = db.prepare(`
      SELECT codigo, categoria, bairro, descricao, data_ocorrido, status, resposta_admin, created_at
      FROM denuncias WHERE codigo = ?
    `).get(codigo.toUpperCase());

    if (!denuncia) {
      return res.status(404).json({ error: 'Denúncia não encontrada. Verifique o código informado.' });
    }

    res.json({ success: true, denuncia });

  } catch (error) {
    console.error('Erro ao buscar denúncia:', error);
    res.status(500).json({ error: 'Erro interno ao buscar a denúncia.' });
  }
});

// GET /api/denuncias/contador - Retorna o total de denúncias
router.get('/contador', (req, res) => {
  try {
    const db = getDatabase();
    const count = db.prepare('SELECT COUNT(*) as total FROM denuncias').get();
    res.json({ success: true, total: count.total });
  } catch (error) {
    console.error('Erro ao contar denúncias:', error);
    res.status(500).json({ error: 'Erro interno.' });
  }
});

module.exports = router;