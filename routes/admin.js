const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { getDatabase } = require('../database');

// Middleware de autenticação (via token simples em header)
function requireAuth(req, res, next) {
  const token = req.headers.authorization;
  if (!token || token !== 'Bearer admin-authenticated') {
    return res.status(401).json({ error: 'Não autorizado. Faça login primeiro.' });
  }
  next();
}

// POST /api/admin/login - Login do administrador
router.post('/login', (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Usuário e senha são obrigatórios.' });
    }

    const db = getDatabase();
    const admin = db.prepare('SELECT * FROM admin WHERE username = ?').get(username);

    if (!admin) {
      return res.status(401).json({ error: 'Usuário ou senha incorretos.' });
    }

    const senhaValida = bcrypt.compareSync(password, admin.password_hash);
    if (!senhaValida) {
      return res.status(401).json({ error: 'Usuário ou senha incorretos.' });
    }

    res.json({
      success: true,
      message: 'Login realizado com sucesso!',
      token: 'admin-authenticated'
    });

  } catch (error) {
    console.error('Erro no login:', error);
    res.status(500).json({ error: 'Erro interno no servidor.' });
  }
});

// PUT /api/admin/change-password - Alterar senha do admin
router.put('/change-password', requireAuth, (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Senha atual e nova senha são obrigatórias.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'A nova senha deve ter pelo menos 6 caracteres.' });
    }

    const db = getDatabase();
    const admin = db.prepare('SELECT * FROM admin WHERE username = ?').get('admin');

    if (!bcrypt.compareSync(currentPassword, admin.password_hash)) {
      return res.status(401).json({ error: 'Senha atual incorreta.' });
    }

    const newHash = bcrypt.hashSync(newPassword, 10);
    db.prepare('UPDATE admin SET password_hash = ? WHERE id = ?').run(newHash, admin.id);

    res.json({ success: true, message: 'Senha alterada com sucesso!' });

  } catch (error) {
    console.error('Erro ao alterar senha:', error);
    res.status(500).json({ error: 'Erro interno no servidor.' });
  }
});

// GET /api/admin/dashboard - Dados do dashboard (requer autenticação)
router.get('/dashboard', requireAuth, (req, res) => {
  try {
    const db = getDatabase();

    const total = db.prepare('SELECT COUNT(*) as total FROM denuncias').get();

    const porCategoria = db.prepare(`
      SELECT categoria, COUNT(*) as quantidade
      FROM denuncias
      GROUP BY categoria
      ORDER BY quantidade DESC
    `).all();

    const porStatus = db.prepare(`
      SELECT status, COUNT(*) as quantidade
      FROM denuncias
      GROUP BY status
      ORDER BY CASE status
        WHEN 'Recebida' THEN 1
        WHEN 'Em análise' THEN 2
        WHEN 'Encaminhada' THEN 3
        WHEN 'Concluída' THEN 4
      END
    `).all();

    const porBairro = db.prepare(`
      SELECT bairro, COUNT(*) as quantidade
      FROM denuncias
      GROUP BY bairro
      ORDER BY quantidade DESC
      LIMIT 20
    `).all();

    const recentes = db.prepare(`
      SELECT id, codigo, categoria, bairro, status, created_at
      FROM denuncias
      ORDER BY created_at DESC
      LIMIT 10
    `).all();

    res.json({
      success: true,
      total: total.total,
      porCategoria,
      porStatus,
      porBairro,
      recentes
    });

  } catch (error) {
    console.error('Erro ao carregar dashboard:', error);
    res.status(500).json({ error: 'Erro interno no servidor.' });
  }
});

// GET /api/admin/denuncias - Listar todas as denúncias (com filtros)
router.get('/denuncias', requireAuth, (req, res) => {
  try {
    const db = getDatabase();
    const { status, categoria, bairro, page = 1, limit = 20 } = req.query;

    let sql = 'SELECT id, codigo, categoria, bairro, descricao, data_ocorrido, status, resposta_admin, created_at, updated_at FROM denuncias WHERE 1=1';
    const params = [];

    if (status) {
      sql += ' AND status = ?';
      params.push(status);
    }
    if (categoria) {
      sql += ' AND categoria = ?';
      params.push(categoria);
    }
    if (bairro) {
      sql += ' AND bairro LIKE ?';
      params.push(`%${bairro}%`);
    }

    // Total de registros para paginação
    const countSql = sql.replace('SELECT id, codigo, categoria, bairro, descricao, data_ocorrido, status, resposta_admin, created_at, updated_at', 'SELECT COUNT(*) as total');
    const totalRegistros = db.prepare(countSql).get(...params);

    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    const offset = (parseInt(page) - 1) * parseInt(limit);
    params.push(parseInt(limit), offset);

    const denuncias = db.prepare(sql).all(...params);

    res.json({
      success: true,
      denuncias,
      total: totalRegistros.total,
      page: parseInt(page),
      totalPages: Math.ceil(totalRegistros.total / parseInt(limit))
    });

  } catch (error) {
    console.error('Erro ao listar denúncias:', error);
    res.status(500).json({ error: 'Erro interno no servidor.' });
  }
});

// GET /api/admin/denuncias/:id - Visualizar denúncia específica
router.get('/denuncias/:id', requireAuth, (req, res) => {
  try {
    const db = getDatabase();
    const denuncia = db.prepare('SELECT * FROM denuncias WHERE id = ?').get(req.params.id);

    if (!denuncia) {
      return res.status(404).json({ error: 'Denúncia não encontrada.' });
    }

    res.json({ success: true, denuncia });

  } catch (error) {
    console.error('Erro ao buscar denúncia:', error);
    res.status(500).json({ error: 'Erro interno no servidor.' });
  }
});

// PUT /api/admin/denuncias/:id/status - Atualizar status da denúncia
router.put('/denuncias/:id/status', requireAuth, (req, res) => {
  try {
    const { status, resposta_admin } = req.body;
    const statusValidos = ['Recebida', 'Em análise', 'Encaminhada', 'Concluída'];

    if (!status || !statusValidos.includes(status)) {
      return res.status(400).json({ error: `Status inválido. Use: ${statusValidos.join(', ')}` });
    }

    const db = getDatabase();
    const denuncia = db.prepare('SELECT id FROM denuncias WHERE id = ?').get(req.params.id);

    if (!denuncia) {
      return res.status(404).json({ error: 'Denúncia não encontrada.' });
    }

    db.prepare(`
      UPDATE denuncias SET status = ?, resposta_admin = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(status, resposta_admin || null, req.params.id);

    res.json({
      success: true,
      message: 'Denúncia atualizada com sucesso!'
    });

  } catch (error) {
    console.error('Erro ao atualizar denúncia:', error);
    res.status(500).json({ error: 'Erro interno no servidor.' });
  }
});

// GET /api/admin/exportar-csv - Exportar denúncias em CSV
router.get('/exportar-csv', requireAuth, (req, res) => {
  try {
    const db = getDatabase();
    const denuncias = db.prepare(`
      SELECT codigo, categoria, bairro, descricao, data_ocorrido, status, resposta_admin, created_at, updated_at
      FROM denuncias
      ORDER BY created_at DESC
    `).all();

    const BOM = '﻿';
    const headers = 'Código,Categoria,Bairro,Descrição,Data do Ocorrido,Status,Resposta do Admin,Data de Criação,Última Atualização';
    const rows = denuncias.map(d => {
      const esc = (v) => {
        if (v === null || v === undefined) return '';
        const s = String(v).replace(/"/g, '""');
        if (s.includes(',') || s.includes('"') || s.includes('\n')) {
          return `"${s}"`;
        }
        return s;
      };
      return `${esc(d.codigo)},${esc(d.categoria)},${esc(d.bairro)},${esc(d.descricao)},${esc(d.data_ocorrido)},${esc(d.status)},${esc(d.resposta_admin)},${esc(d.created_at)},${esc(d.updated_at)}`;
    });

    const csv = BOM + headers + '\n' + rows.join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename=denuncias-juazeiro-${new Date().toISOString().split('T')[0]}.csv`);
    res.send(csv);

  } catch (error) {
    console.error('Erro ao exportar CSV:', error);
    res.status(500).json({ error: 'Erro interno no servidor.' });
  }
});

module.exports = router;