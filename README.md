# 📢 Denúncia Juazeiro - Portal de Denúncias Anônimas

![License](https://img.shields.io/badge/license-MIT-green)
![Node](https://img.shields.io/badge/node-%3E%3D18-brightgreen)

> Plataforma oficial de denúncias anônimas para a cidade de **Juazeiro, Bahia**.

## 🛡️ Sobre o Projeto

O **Denúncia Juazeiro** é um portal web que permite à população fazer denúncias anônimas sobre diversos tipos de ocorrências na cidade. O sistema garante o anonimato total do denunciante, não coletando IP, dados pessoais ou cookies de rastreamento.

### Funcionalidades

- ✅ Denúncias 100% anônimas
- ✅ 10 categorias de denúncia
- ✅ Upload de fotos/vídeos (opcional)
- ✅ Código de acompanhamento único de 8 dígitos
- ✅ Acompanhamento público do status da denúncia
- ✅ Painel administrativo completo
- ✅ Gráficos e estatísticas
- ✅ Exportação de dados em CSV
- ✅ Design responsivo (funciona em celular)
- ✅ Rate limiting anti-spam

## 🚀 Tecnologias

| Tecnologia | Versão |
|------------|--------|
| Node.js | >= 18 |
| Express | 4.x |
| SQLite (better-sqlite3) | 11.x |
| bcryptjs | 2.x |
| Multer | 1.x |
| dotenv | 16.x |

## 📁 Estrutura do Projeto

```
denuncia-juazeiro/
├── package.json
├── server.js              # Servidor principal
├── database.js            # Configuração do banco SQLite
├── .env                   # Variáveis de ambiente
├── .env.example           # Modelo de variáveis de ambiente
├── render.yaml            # Config para deploy no Render
├── vercel.json            # Config para deploy no Vercel
├── README.md              # Este arquivo
├── data/
│   └── denuncias.db       # Banco SQLite (criado automaticamente)
├── uploads/               # Arquivos enviados (criado automaticamente)
├── public/
│   ├── index.html         # Página inicial
│   ├── denunciar.html     # Formulário de denúncia
│   ├── acompanhar.html    # Acompanhamento de denúncia
│   ├── admin-login.html   # Login do admin
│   ├── admin-dashboard.html # Painel administrativo
│   ├── css/
│   │   └── style.css      # Estilos
│   └── js/
│       └── main.js        # JavaScript frontend
└── routes/
    ├── denuncias.js       # Rotas de denúncias
    └── admin.js           # Rotas administrativas
```

## 🔧 Instalação e Execução Local

### Pré-requisitos

- Node.js 18 ou superior
- NPM ou Yarn

### Passo a passo

```bash
# 1. Clone o repositório
git clone https://github.com/seu-usuario/denuncia-juazeiro.git
cd denuncia-juazeiro

# 2. Instale as dependências
npm install

# 3. Inicie o servidor
npm start
```

O servidor iniciará em: **http://localhost:3000**

### Credenciais do Administrador

| Campo | Valor |
|-------|-------|
| **Usuário** | `admin` |
| **Senha** | `Juazeiro@2024` |

> ⚠️ **Importante:** Altere a senha após o primeiro acesso pelo painel administrativo.

## ☁️ Deploy Gratuito no Render.com

### Passo a passo

1. **Crie uma conta no Render.com**
   - Acesse [render.com](https://render.com)
   - Clique em "Get Started for Free"
   - Faça login com sua conta do GitHub

2. **Conecte seu repositório GitHub**
   - No dashboard, clique em "New +" > "Web Service"
   - Conecte sua conta do GitHub
   - Selecione o repositório `denuncia-juazeiro`

3. **Configure o Web Service**
   - **Name:** `denuncia-juazeiro`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
   - **Plan:** Free

4. **Clique em "Create Web Service"**

5. **Aguarde o deploy**
   - O Render vai buildar e fazer deploy automaticamente
   - O processo leva de 2 a 5 minutos

6. **Acesse seu site**
   - URL será algo como: `https://denuncia-juazeiro.onrender.com`

> 💡 **Dica:** O Render.com oferece SSL/TLS automático (HTTPS) gratuitamente.

## ☁️ Deploy Gratuito no Vercel (Alternativa)

### Passo a passo

1. **Crie uma conta no Vercel**
   - Acesse [vercel.com](https://vercel.com)
   - Clique em "Sign Up" e use sua conta do GitHub

2. **Conecte seu repositório**
   - No dashboard, clique em "Add New..." > "Project"
   - Importe o repositório `denuncia-juazeiro`

3. **Configurações automáticas**
   - O Vercel detectará o `vercel.json` automaticamente
   - **Build Command:** deixe em branco (usamos o config)
   - **Output Directory:** deixe em branco

4. **Clique em "Deploy"**

5. **Acesse seu site**
   - URL será algo como: `https://denuncia-juazeiro.vercel.app`

> ⚠️ **Nota:** O Vercel tem limitações para aplicações Node com SQLite. Recomendamos o Render.com para este projeto.

## 📱 Como Usar

### Para o Cidadão

1. Acesse a página inicial
2. Clique em "FAZER DENÚNCIA AGORA"
3. Preencha o formulário (categoria, bairro, descrição, data)
4. Opcionalmente anexe fotos ou vídeos
5. Envie e guarde o código de acompanhamento gerado
6. Use o código na página "Acompanhar" para ver o status

### Para o Administrador

1. Acesse `/admin-login.html`
2. Faça login com as credenciais
3. Visualize estatísticas no Dashboard
4. Gerencie denúncias na aba "Denúncias"
5. Atualize status e responda às denúncias
6. Exporte dados em CSV quando necessário

## 🔒 Segurança

- ✅ **Sem coleta de IP** do denunciante
- ✅ **Sem cookies de rastreamento**
- ✅ **Sem dados pessoais** solicitados
- ✅ Senhas criptografadas com **bcrypt**
- ✅ **Rate limiting** (máx 5 denúncias/hora/IP)
- ✅ **Proteção contra SQL injection** (parâmetros preparados)
- ✅ Códigos de acompanhamento **criptograficamente aleatórios**

## 📄 Licença

Este projeto está sob a licença MIT.

---

<p align="center">
  <strong>Denúncia Juazeiro</strong> - Sua voz anônima faz a diferença! 🛡️
</p>