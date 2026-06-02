/* ═══════════════════════════════════════════════════════════
   Denúncia Juazeiro - Portal de Denúncias Anônimas
   JavaScript principal
   ═══════════════════════════════════════════════════════════ */

// ─── Utilitários ─────────────────────────────────────────────
const API = {
  DENUNCIAS: '/api/denuncias',
  ADMIN: '/api/admin'
};

function showAlert(message, type = 'success') {
  const alertDiv = document.createElement('div');
  alertDiv.className = `alert alert-${type}`;
  alertDiv.innerHTML = `<span>${message}</span>`;
  alertDiv.style.cursor = 'pointer';
  alertDiv.onclick = () => alertDiv.remove();
  return alertDiv;
}

function getAuthToken() {
  return localStorage.getItem('adminToken');
}

function isAuthenticated() {
  return !!getAuthToken();
}

function logout() {
  localStorage.removeItem('adminToken');
  window.location.href = '/admin-login.html';
}

// ─── Página Inicial - Carregar contador ──────────────────────
async function carregarContador() {
  const el = document.getElementById('contador-denuncias');
  if (!el) return;

  try {
    const res = await fetch(`${API.DENUNCIAS}/contador`);
    const data = await res.json();
    if (data.success) {
      el.textContent = data.total;
    }
  } catch (err) {
    console.error('Erro ao carregar contador:', err);
    el.textContent = '0';
  }
}

// ─── Formulário de Denúncia ──────────────────────────────────
async function enviarDenuncia(event) {
  event.preventDefault();

  const form = event.target;
  const submitBtn = form.querySelector('button[type="submit"]');
  const resultDiv = document.getElementById('resultado-denuncia');

  // Validação
  const campos = {
    categoria: document.getElementById('categoria'),
    bairro: document.getElementById('bairro'),
    descricao: document.getElementById('descricao'),
    data_ocorrido: document.getElementById('data_ocorrido')
  };

  let valido = true;
  Object.entries(campos).forEach(([key, el]) => {
    const errorEl = document.getElementById(`erro-${key}`);
    if (!el.value.trim()) {
      el.classList.add('error');
      if (errorEl) {
        errorEl.textContent = 'Este campo é obrigatório.';
        errorEl.classList.add('visible');
      }
      valido = false;
    } else {
      el.classList.remove('error');
      if (errorEl) {
        errorEl.textContent = '';
        errorEl.classList.remove('visible');
      }
    }
  });

  if (campos.descricao.value.trim().length < 20) {
    campos.descricao.classList.add('error');
    const errorEl = document.getElementById('erro-descricao');
    if (errorEl) {
      errorEl.textContent = 'A descrição deve ter pelo menos 20 caracteres.';
      errorEl.classList.add('visible');
    }
    valido = false;
  }

  if (!valido) return;

  submitBtn.disabled = true;
  submitBtn.textContent = 'Enviando...';

  try {
    const arquivoInput = document.getElementById('arquivo');
    const hasFile = arquivoInput && arquivoInput.files && arquivoInput.files[0];

    let url = `${API.DENUNCIAS}/`;
    let body;
    let headers = {};

    if (hasFile) {
      url = `${API.DENUNCIAS}/com-arquivo`;
      const formData = new FormData();
      formData.append('categoria', campos.categoria.value);
      formData.append('bairro', campos.bairro.value.trim());
      formData.append('descricao', campos.descricao.value.trim());
      formData.append('data_ocorrido', campos.data_ocorrido.value);
      formData.append('arquivo', arquivoInput.files[0]);
      body = formData;
    } else {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify({
        categoria: campos.categoria.value,
        bairro: campos.bairro.value.trim(),
        descricao: campos.descricao.value.trim(),
        data_ocorrido: campos.data_ocorrido.value
      });
    }

    const res = await fetch(url, {
      method: 'POST',
      headers,
      body
    });

    const data = await res.json();

    if (res.ok && data.success) {
      // Mostra o código de acompanhamento
      resultDiv.innerHTML = `
        <div class="codigo-display">
          <div class="codigo-label">🔐 Seu código de acompanhamento é:</div>
          <div class="codigo-value">${data.codigo}</div>
          <div class="codigo-aviso">
            ⚠️ Guarde este código! Ele é a única forma de acompanhar sua denúncia.
          </div>
        </div>
        <div class="alert alert-success">
          ${data.message}
        </div>
        <button type="button" class="btn btn-secondary" onclick="window.location.href='/'">
          ← Voltar ao início
        </button>
      `;
      form.style.display = 'none';
    } else {
      resultDiv.innerHTML = `<div class="alert alert-error">${data.error || 'Erro ao enviar denúncia.'}</div>`;
    }
  } catch (err) {
    console.error('Erro:', err);
    resultDiv.innerHTML = `<div class="alert alert-error">Erro de conexão. Tente novamente.</div>`;
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'ENVIAR DENÚNCIA';
  }
}

// ─── Acompanhar Denúncia ─────────────────────────────────────
async function acompanharDenuncia(event) {
  event.preventDefault();
  const codigoInput = document.getElementById('codigo-acompanhamento');
  const resultDiv = document.getElementById('resultado-acompanhamento');
  const codigo = codigoInput.value.trim().toUpperCase();

  if (!codigo || codigo.length !== 8) {
    resultDiv.innerHTML = '<div class="alert alert-error">Informe um código válido de 8 dígitos.</div>';
    return;
  }

  resultDiv.innerHTML = '<div class="loading"><div class="loading-spinner"></div><p>Buscando denúncia...</p></div>';

  try {
    const res = await fetch(`${API.DENUNCIAS}/acompanhar/${codigo}`);
    const data = await res.json();

    if (data.success) {
      const d = data.denuncia;
      const statusClass = {
        'Recebida': 'status-recebida',
        'Em análise': 'status-analise',
        'Encaminhada': 'status-encaminhada',
        'Concluída': 'status-concluida'
      }[d.status] || 'status-recebida';

      const statusIcon = {
        'Recebida': '📥',
        'Em análise': '🔍',
        'Encaminhada': '📋',
        'Concluída': '✅'
      }[d.status] || '📌';

      resultDiv.innerHTML = `
        <div class="acompanhar-card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;">
            <h3 style="color:var(--verde-escuro);">Denúncia #${d.codigo}</h3>
            <span class="status-badge ${statusClass}">${statusIcon} ${d.status}</span>
          </div>

          <div class="acompanhar-info">
            <div class="acompanhar-info-item">
              <strong>Categoria</strong>
              <span>${d.categoria}</span>
            </div>
            <div class="acompanhar-info-item">
              <strong>Bairro</strong>
              <span>${d.bairro}</span>
            </div>
            <div class="acompanhar-info-item">
              <strong>Data do Ocorrido</strong>
              <span>${new Date(d.data_ocorrido).toLocaleDateString('pt-BR')}</span>
            </div>
            <div class="acompanhar-info-item">
              <strong>Data do Registro</strong>
              <span>${new Date(d.created_at).toLocaleString('pt-BR')}</span>
            </div>
          </div>

          <div style="margin-top:1rem;">
            <strong style="font-size:0.85rem;">Descrição:</strong>
            <p style="margin-top:0.5rem;color:var(--texto);white-space:pre-wrap;">${d.descricao}</p>
          </div>

          ${d.resposta_admin ? `
            <div class="resposta-admin">
              <h4>📝 Resposta do Administrador</h4>
              <p style="white-space:pre-wrap;">${d.resposta_admin}</p>
            </div>
          ` : ''}
        </div>
      `;
    } else {
      resultDiv.innerHTML = `<div class="alert alert-error">${data.error || 'Denúncia não encontrada.'}</div>`;
    }
  } catch (err) {
    console.error('Erro:', err);
    resultDiv.innerHTML = '<div class="alert alert-error">Erro de conexão. Tente novamente.</div>';
  }
}

// ─── Admin Login ──────────────────────────────────────────────
async function adminLogin(event) {
  event.preventDefault();
  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;
  const errorDiv = document.getElementById('login-error');

  if (!username || !password) {
    errorDiv.textContent = 'Preencha todos os campos.';
    errorDiv.style.display = 'block';
    return;
  }

  errorDiv.style.display = 'none';

  try {
    const res = await fetch(`${API.ADMIN}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    const data = await res.json();

    if (data.success) {
      localStorage.setItem('adminToken', data.token);
      window.location.href = '/admin-dashboard.html';
    } else {
      errorDiv.textContent = data.error || 'Usuário ou senha incorretos.';
      errorDiv.style.display = 'block';
    }
  } catch (err) {
    console.error('Erro:', err);
    errorDiv.textContent = 'Erro de conexão. Tente novamente.';
    errorDiv.style.display = 'block';
  }
}

// ─── Admin Dashboard ──────────────────────────────────────────
async function carregarDashboard() {
  if (!isAuthenticated()) {
    window.location.href = '/admin-login.html';
    return;
  }

  try {
    const res = await fetch(`${API.ADMIN}/dashboard`, {
      headers: { 'Authorization': `Bearer ${getAuthToken()}` }
    });

    if (res.status === 401) {
      logout();
      return;
    }

    const data = await res.json();

    if (!data.success) {
      document.getElementById('dashboard-content').innerHTML =
        `<div class="alert alert-error">${data.error}</div>`;
      return;
    }

    // Cards do topo
    document.getElementById('total-denuncias').textContent = data.total;

    // Status
    const statusMap = {};
    data.porStatus.forEach(s => { statusMap[s.status] = s.quantidade; });
    document.getElementById('status-recebidas').textContent = statusMap['Recebida'] || 0;
    document.getElementById('status-analise').textContent = statusMap['Em análise'] || 0;
    document.getElementById('status-concluidas').textContent = statusMap['Concluída'] || 0;

    // Gráfico de categorias
    const maxCategoria = data.porCategoria.length > 0 ? data.porCategoria[0].quantidade : 1;
    const categoriasHtml = data.porCategoria.map(c => `
      <div class="bar-chart-item">
        <span class="bar-chart-label">${c.categoria}</span>
        <div class="bar-chart-bar">
          <div class="bar-chart-fill" style="width: ${(c.quantidade / maxCategoria) * 100}%">
            ${c.quantidade}
          </div>
        </div>
      </div>
    `).join('');
    document.getElementById('grafico-categorias').innerHTML = categoriasHtml;

    // Bairros
    const maxBairro = data.porBairro.length > 0 ? data.porBairro[0].quantidade : 1;
    const bairrosHtml = data.porBairro.map(b => `
      <div class="bar-chart-item">
        <span class="bar-chart-label">${b.bairro}</span>
        <div class="bar-chart-bar">
          <div class="bar-chart-fill" style="width: ${(b.quantidade / maxBairro) * 100}%">
            ${b.quantidade}
          </div>
        </div>
      </div>
    `).join('');
    document.getElementById('grafico-bairros').innerHTML = bairrosHtml;

    // Denúncias recentes
    const statusClass = {
      'Recebida': 'status-recebida',
      'Em análise': 'status-analise',
      'Encaminhada': 'status-encaminhada',
      'Concluída': 'status-concluida'
    };

    if (data.recentes.length === 0) {
      document.getElementById('recentes-tbody').innerHTML =
        '<tr><td colspan="5" style="text-align:center;color:var(--texto-claro);">Nenhuma denúncia registrada ainda.</td></tr>';
    } else {
      document.getElementById('recentes-tbody').innerHTML = data.recentes.map(r => `
        <tr>
          <td><code style="font-family:var(--fonte-mono);font-weight:600;">${r.codigo}</code></td>
          <td>${r.categoria}</td>
          <td>${r.bairro}</td>
          <td><span class="status-badge ${statusClass[r.status] || 'status-recebida'}">${r.status}</span></td>
          <td>${new Date(r.created_at).toLocaleString('pt-BR')}</td>
        </tr>
      `).join('');
    }

  } catch (err) {
    console.error('Erro ao carregar dashboard:', err);
    document.getElementById('dashboard-content').innerHTML =
      '<div class="alert alert-error">Erro ao carregar dados do dashboard.</div>';
  }
}

// ─── Listar denúncias (admin) ─────────────────────────────────
let todasDenuncias = [];
let paginaAtual = 1;

async function carregarDenuncias(page = 1, filtros = {}) {
  if (!isAuthenticated()) {
    window.location.href = '/admin-login.html';
    return;
  }

  paginaAtual = page;
  const tbody = document.getElementById('denuncias-tbody');
  if (!tbody) return;

  tbody.innerHTML =
    '<tr><td colspan="7" style="text-align:center;padding:2rem;"><div class="loading-spinner"></div><p>Carregando...</p></td></tr>';

  try {
    let url = `${API.ADMIN}/denuncias?page=${page}&limit=20`;
    if (filtros.status) url += `&status=${encodeURIComponent(filtros.status)}`;
    if (filtros.categoria) url += `&categoria=${encodeURIComponent(filtros.categoria)}`;

    const res = await fetch(url, {
      headers: { 'Authorization': `Bearer ${getAuthToken()}` }
    });

    if (res.status === 401) { logout(); return; }
    const data = await res.json();

    if (!data.success) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;">${data.error}</td></tr>`;
      return;
    }

    todasDenuncias = data.denuncias;

    const statusClass = {
      'Recebida': 'status-recebida',
      'Em análise': 'status-analise',
      'Encaminhada': 'status-encaminhada',
      'Concluída': 'status-concluida'
    };

    if (data.denuncias.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--texto-claro);">Nenhuma denúncia encontrada.</td></tr>';
    } else {
      tbody.innerHTML = data.denuncias.map(d => `
        <tr style="cursor:pointer;" onclick="verDenuncia(${d.id})">
          <td><code style="font-family:var(--fonte-mono);font-weight:600;">${d.codigo}</code></td>
          <td>${d.categoria}</td>
          <td>${d.bairro}</td>
          <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${d.descricao}</td>
          <td><span class="status-badge ${statusClass[d.status] || 'status-recebida'}">${d.status}</span></td>
          <td>${new Date(d.created_at).toLocaleString('pt-BR')}</td>
          <td>
            <button class="btn btn-primary btn-sm" onclick="event.stopPropagation();verDenuncia(${d.id})">
              Ver
            </button>
          </td>
        </tr>
      `).join('');
    }

    // Paginação
    const paginacao = document.getElementById('paginacao');
    if (paginacao) {
      if (data.totalPages <= 1) {
        paginacao.innerHTML = '';
      } else {
        let html = '<div style="display:flex;gap:0.5rem;justify-content:center;align-items:center;margin-top:1rem;">';
        if (data.page > 1) {
          html += `<button class="btn btn-secondary btn-sm" onclick="aplicarFiltros(${data.page - 1})">← Anterior</button>`;
        }
        html += `<span style="font-size:0.9rem;color:var(--texto-claro);">Página ${data.page} de ${data.totalPages}</span>`;
        if (data.page < data.totalPages) {
          html += `<button class="btn btn-secondary btn-sm" onclick="aplicarFiltros(${data.page + 1})">Próxima →</button>`;
        }
        html += '</div>';
        paginacao.innerHTML = html;
      }
    }

  } catch (err) {
    console.error('Erro:', err);
    if (tbody) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--erro);">Erro ao carregar denúncias.</td></tr>';
    }
  }
}

function aplicarFiltros(page = 1) {
  const status = document.getElementById('filtro-status')?.value || '';
  const categoria = document.getElementById('filtro-categoria')?.value || '';
  carregarDenuncias(page, { status, categoria });
}

// ─── Ver detalhes da denúncia (admin) ─────────────────────────
async function verDenuncia(id) {
  const modal = document.getElementById('modal-denuncia');
  const content = document.getElementById('modal-denuncia-content');

  if (!modal || !content) return;

  modal.classList.add('active');
  content.innerHTML = '<div class="loading"><div class="loading-spinner"></div></div>';

  try {
    const res = await fetch(`${API.ADMIN}/denuncias/${id}`, {
      headers: { 'Authorization': `Bearer ${getAuthToken()}` }
    });

    if (res.status === 401) { logout(); return; }
    const data = await res.json();

    if (!data.success) {
      content.innerHTML = `<div class="alert alert-error">${data.error}</div>`;
      return;
    }

    const d = data.denuncia;
    const statusClass = {
      'Recebida': 'status-recebida',
      'Em análise': 'status-analise',
      'Encaminhada': 'status-encaminhada',
      'Concluída': 'status-concluida'
    };

    content.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;flex-wrap:wrap;gap:0.5rem;">
        <h4 style="color:var(--verde-escuro);">Denúncia
          <code style="font-family:var(--fonte-mono);">#${d.codigo}</code>
        </h4>
        <span class="status-badge ${statusClass[d.status] || 'status-recebida'}">${d.status}</span>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-bottom:1.5rem;">
        <div>
          <strong style="font-size:0.8rem;color:var(--texto-claro);">Categoria</strong>
          <p>${d.categoria}</p>
        </div>
        <div>
          <strong style="font-size:0.8rem;color:var(--texto-claro);">Bairro</strong>
          <p>${d.bairro}</p>
        </div>
        <div>
          <strong style="font-size:0.8rem;color:var(--texto-claro);">Data do Ocorrido</strong>
          <p>${new Date(d.data_ocorrido).toLocaleDateString('pt-BR')}</p>
        </div>
        <div>
          <strong style="font-size:0.8rem;color:var(--texto-claro);">Data do Registro</strong>
          <p>${new Date(d.created_at).toLocaleString('pt-BR')}</p>
        </div>
      </div>

      <div style="margin-bottom:1.5rem;">
        <strong style="font-size:0.8rem;color:var(--texto-claro);">Descrição</strong>
        <p style="margin-top:0.5rem;white-space:pre-wrap;background:var(--cinza-claro);padding:1rem;border-radius:var(--radius);">${d.descricao}</p>
      </div>

      ${d.arquivo_mime ? `
        <div style="margin-bottom:1.5rem;">
          <strong style="font-size:0.8rem;color:var(--texto-claro);">Arquivo anexado</strong>
          <p style="margin-top:0.25rem;">📎 ${d.arquivo_mime}</p>
        </div>
      ` : ''}

      ${d.resposta_admin ? `
        <div style="margin-bottom:1.5rem;background:var(--verde-pastel);padding:1rem;border-radius:var(--radius);border-left:4px solid var(--verde);">
          <strong style="color:var(--verde-escuro);">Resposta do Administrador:</strong>
          <p style="margin-top:0.5rem;white-space:pre-wrap;">${d.resposta_admin}</p>
        </div>
      ` : ''}

      <hr style="border:none;border-top:1px solid var(--cinza);margin:1.5rem 0;">

      <form id="form-atualizar-denuncia" onsubmit="atualizarDenuncia(event, ${d.id})">
        <div class="form-group">
          <label for="modal-status">Status</label>
          <select class="form-control" id="modal-status" required>
            <option value="Recebida" ${d.status === 'Recebida' ? 'selected' : ''}>📥 Recebida</option>
            <option value="Em análise" ${d.status === 'Em análise' ? 'selected' : ''}>🔍 Em análise</option>
            <option value="Encaminhada" ${d.status === 'Encaminhada' ? 'selected' : ''}>📋 Encaminhada</option>
            <option value="Concluída" ${d.status === 'Concluída' ? 'selected' : ''}>✅ Concluída</option>
          </select>
        </div>
        <div class="form-group">
          <label for="modal-resposta">Resposta / Observação</label>
          <textarea class="form-control" id="modal-resposta" rows="4" placeholder="Descreva as ações tomadas...">${d.resposta_admin || ''}</textarea>
        </div>
        <div style="display:flex;gap:1rem;">
          <button type="submit" class="btn btn-primary">Salvar Alterações</button>
        </div>
      </form>
    `;

  } catch (err) {
    console.error('Erro:', err);
    content.innerHTML = '<div class="alert alert-error">Erro ao carregar detalhes.</div>';
  }
}

// ─── Atualizar denúncia (admin) ───────────────────────────────
async function atualizarDenuncia(event, id) {
  event.preventDefault();
  const status = document.getElementById('modal-status').value;
  const resposta = document.getElementById('modal-resposta').value;
  const form = event.target;
  const btn = form.querySelector('button[type="submit"]');
  const originalText = btn.textContent;

  btn.disabled = true;
  btn.textContent = 'Salvando...';

  try {
    const res = await fetch(`${API.ADMIN}/denuncias/${id}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getAuthToken()}`
      },
      body: JSON.stringify({ status, resposta_admin: resposta })
    });

    if (res.status === 401) { logout(); return; }
    const data = await res.json();

    if (data.success) {
      alert('✅ Denúncia atualizada com sucesso!');
      fecharModal();
      aplicarFiltros(paginaAtual);
    } else {
      alert('❌ ' + (data.error || 'Erro ao atualizar.'));
    }
  } catch (err) {
    console.error('Erro:', err);
    alert('❌ Erro de conexão.');
  } finally {
    btn.disabled = false;
    btn.textContent = originalText;
  }
}

// ─── Fechar modal ──────────────────────────────────────────────
function fecharModal() {
  const modal = document.getElementById('modal-denuncia');
  if (modal) modal.classList.remove('active');
}

// Fechar modal ao clicar fora
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    fecharModal();
  }
});

// Fechar modal com ESC
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') fecharModal();
});

// ─── Exportar CSV ──────────────────────────────────────────────
async function exportarCSV() {
  if (!isAuthenticated()) {
    window.location.href = '/admin-login.html';
    return;
  }

  try {
    const res = await fetch(`${API.ADMIN}/exportar-csv`, {
      headers: { 'Authorization': `Bearer ${getAuthToken()}` }
    });

    if (res.status === 401) { logout(); return; }

    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `denuncias-juazeiro-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  } catch (err) {
    console.error('Erro:', err);
    alert('❌ Erro ao exportar CSV.');
  }
}

// ─── Inicialização ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Carrega contador na página inicial
  carregarContador();

  // Se estiver no dashboard, carrega dados
  if (document.getElementById('dashboard-content')) {
    carregarDashboard();
  }

  // Se estiver na listagem de denúncias
  if (document.getElementById('denuncias-tbody')) {
    carregarDenuncias();
  }

  // Protege páginas admin
  const adminPages = ['admin-dashboard.html'];
  const currentPage = window.location.pathname.split('/').pop();
  if (adminPages.includes(currentPage) && !isAuthenticated()) {
    window.location.href = '/admin-login.html';
  }
});