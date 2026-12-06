const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const qrcode = require('qrcode');

const PORT = process.env.PORT || 5000;
const NGROK_URL = process.argv[2] ? process.argv[2].replace(/\/$/, '') : null;
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const DATA_DIR = path.join(__dirname, 'data');
const MEMORIAS_FILE = path.join(DATA_DIR, 'memorias.json');

// Garante que a pasta uploads existe
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR);
}

// Garante que a pasta data existe
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR);
}

// Cria arquivo memorias.json se não existir
if (!fs.existsSync(MEMORIAS_FILE)) {
  fs.writeFileSync(MEMORIAS_FILE, JSON.stringify([]));
}

// Identificar IP da rede
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  let fallbackIp = 'localhost';

  for (const name of Object.keys(interfaces)) {
    // Ignorar adaptadores virtuais do WSL, Hyper-V, VirtualBox
    if (name.toLowerCase().includes('wsl') || 
        name.toLowerCase().includes('vethernet') || 
        name.toLowerCase().includes('virtual')) {
      continue;
    }

    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        // Preferência para Wi-Fi
        if (name.toLowerCase().includes('wi-fi') || name.toLowerCase().includes('wlan')) {
          return iface.address;
        }
        fallbackIp = iface.address;
      }
    }
  }
  return fallbackIp !== 'localhost' ? fallbackIp : 'localhost';
}

const localIP = getLocalIP();

const mimeTypes = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.webp': 'image/webp'
};

// Rotas permitidas para acesso externo (celular via ngrok ou rede local)
const ROTAS_PUBLICAS = ['/mobile', '/upload', '/api/config', '/api/ip', '/api/eventos'];

// Verifica se a requisição veio do próprio computador (localhost)
function isLocalhost(req) {
  const addr = req.socket.remoteAddress || '';
  return addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1';
}

// Página de bloqueio amigável para tentativas externas de acessar a galeria
function paginaBloqueio(res) {
  res.writeHead(403, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(`<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Acesso Restrito</title>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    body {
      font-family: 'Segoe UI', sans-serif;
      background: linear-gradient(135deg, #1F5A96 0%, #163f6b 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .card {
      background: white;
      border-radius: 12px;
      padding: 40px 32px;
      max-width: 400px;
      width: 100%;
      text-align: center;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
    }
    .icone { font-size: 56px; margin-bottom: 16px; }
    h1 { font-size: 22px; color: #1a1a2e; margin-bottom: 10px; }
    p { font-size: 14px; color: #6b7280; line-height: 1.6; margin-bottom: 24px; }
    .btn {
      display: inline-block;
      background: #E8530A;
      color: white;
      padding: 14px 28px;
      border-radius: 8px;
      text-decoration: none;
      font-weight: 600;
      font-size: 14px;
      letter-spacing: 0.5px;
    }
    .linha { height: 3px; background: linear-gradient(90deg, #1F5A96, #E8530A); border-radius: 2px; margin-bottom: 24px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="icone">📷</div>
    <div class="linha"></div>
    <h1>Área de Envio de Fotos</h1>
    <p>Esta página é exclusiva para o envio de fotos.<br>
       A galeria só pode ser acessada no computador do evento.</p>
    <a href="/mobile" class="btn">Ir para Envio de Foto</a>
  </div>
</body>
</html>`);
}

const server = http.createServer((req, res) => {
  // ── CONTROLE DE ACESSO ───────────────────────────────────────────────────────
  // Requisições externas (celular) só têm acesso às rotas públicas.
  // A galeria e todos os outros recursos são exclusivos do localhost (PC).
  if (!isLocalhost(req)) {
    const rotaBase = req.url.split('?')[0]; // ignora query string
    const permitida = ROTAS_PUBLICAS.some(r => rotaBase === r || rotaBase.startsWith('/css/') || rotaBase.startsWith('/assets/'));
    if (!permitida) {
      paginaBloqueio(res);
      return;
    }
  }

  if (req.method === 'GET' && req.url === '/api/memorias') {
    // Retornar as memórias enviadas pelo celular
    fs.readFile(MEMORIAS_FILE, 'utf8', (err, data) => {
      if (err) {
        res.writeHead(500);
        return res.end('Erro interno');
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(data);
    });
    return;
  }

  if (req.method === 'GET' && req.url === '/api/eventos') {
    // Eventos das memórias de exemplo (hardcoded no desktop)
    const EVENTOS_BASE = [
      'espetáculo 2023', 'formação', 'espetáculo 2024',
      'institucional', 'festival', 'memória histórica'
    ];

    fs.readFile(MEMORIAS_FILE, 'utf8', (err, data) => {
      if (err) {
        // Mesmo com erro, retorna pelo menos os eventos base
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(EVENTOS_BASE));
        return;
      }
      try {
        const memorias = JSON.parse(data || '[]');
        const eventosSet = new Set(EVENTOS_BASE);
        memorias.forEach(m => {
          if (m.evento && m.evento.trim() !== '') {
            eventosSet.add(m.evento.trim().toLowerCase());
          }
        });

        // Ler também eventos salvos pelo desktop no localStorage (via script.js)
        // Inclui eventos de memórias do usuário que estão no servidor
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(Array.from(eventosSet)));
      } catch (e) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(EVENTOS_BASE));
      }
    });
    return;
  }

  // Deletar memória no servidor (apenas para fotos mobile)
  if (req.method === 'DELETE' && req.url.startsWith('/api/memorias/')) {
    const id = req.url.split('/').pop();
    try {
      const memoriasData = fs.readFileSync(MEMORIAS_FILE, 'utf8');
      let memorias = JSON.parse(memoriasData || '[]');
      
      const index = memorias.findIndex(m => m.id === id);
      if (index !== -1) {
        const memoria = memorias[index];
        // Remover a imagem se existir
        if (memoria.foto && memoria.foto.startsWith('uploads/')) {
          const filepath = path.join(__dirname, memoria.foto);
          if (fs.existsSync(filepath)) {
            fs.unlinkSync(filepath);
          }
        }
        // Remover do array
        memorias.splice(index, 1);
        fs.writeFileSync(MEMORIAS_FILE, JSON.stringify(memorias, null, 2));
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
    } catch (err) {
      console.error('Erro ao deletar:', err);
      res.writeHead(500);
      res.end('Erro interno');
    }
    return;
  }

  // Aprovar memória no servidor
  if (req.method === 'PUT' && req.url.startsWith('/api/memorias/')) {
    const id = req.url.split('/').pop();
    try {
      const memoriasData = fs.readFileSync(MEMORIAS_FILE, 'utf8');
      let memorias = JSON.parse(memoriasData || '[]');
      
      const index = memorias.findIndex(m => m.id === id);
      if (index !== -1) {
        memorias[index].status = 'aprovado';
        fs.writeFileSync(MEMORIAS_FILE, JSON.stringify(memorias, null, 2));
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
    } catch (err) {
      console.error('Erro ao aprovar:', err);
      res.writeHead(500);
      res.end('Erro interno');
    }
    return;
  }

  if (req.method === 'GET' && req.url === '/api/ip') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ip: localIP }));
    return;
  }

  if (req.method === 'GET' && req.url === '/api/config') {
    const mobileUrl = NGROK_URL
      ? `${NGROK_URL}/mobile`
      : `http://${localIP}:${PORT}/mobile`;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ mobileUrl, ngrokAtivo: !!NGROK_URL }));
    return;
  }

  if (req.method === 'POST' && req.url === '/upload') {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        if (!payload.fotoBase64) {
          res.writeHead(400);
          return res.end('Foto não enviada.');
        }

        // Processar base64
        const matches = payload.fotoBase64.match(/^data:image\/([A-Za-z-+\/]+);base64,(.+)$/);
        if (!matches || matches.length !== 3) {
          res.writeHead(400);
          return res.end('Formato de imagem inválido.');
        }

        let ext = matches[1].toLowerCase();
        if (ext === 'jpeg') ext = 'jpg';
        const imageBuffer = Buffer.from(matches[2], 'base64');
        const id = 'mobile_' + Date.now();
        const filename = `${id}.${ext}`;
        const filepath = path.join(UPLOADS_DIR, filename);

        // Salva arquivo
        fs.writeFileSync(filepath, imageBuffer);

        // Atualiza memorias.json
        const memoriasData = fs.readFileSync(MEMORIAS_FILE, 'utf8');
        const memorias = JSON.parse(memoriasData || '[]');

        const novaMemoria = {
          id: id,
          titulo: payload.titulo,
          evento: (payload.evento || '').trim().toLowerCase(),
          desc: payload.desc,
          data: payload.data || new Date().toISOString().split('T')[0],
          tipo: 'comunidade',
          status: 'pendente',
          foto: `uploads/${filename}`
        };

        memorias.push(novaMemoria);
        fs.writeFileSync(MEMORIAS_FILE, JSON.stringify(memorias, null, 2));

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, id }));
      } catch (err) {
        console.error('Erro no upload:', err);
        res.writeHead(500);
        res.end('Erro ao salvar.');
      }
    });
    return;
  }

  // Tratamento de rotas estáticas
  let rotaRequisitada = req.url.split('?')[0];
  try {
    rotaRequisitada = decodeURIComponent(rotaRequisitada);
  } catch (err) { }

  let filePath = path.join(__dirname, rotaRequisitada === '/' ? 'index.html' : rotaRequisitada);

  // Rota para celular
  if (rotaRequisitada === '/mobile') {
    filePath = path.join(__dirname, 'templates', 'mobile.html');
  }

  // 🛡️ PROTEÇÃO CONTRA ACESSO A ARQUIVOS SENSÍVEIS E PATH TRAVERSAL
  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('🔒 Acesso negado (Tentativa de acesso externo bloqueada).');
  }

  const arquivosProtegidos = ['memorias.json', 'servidor.js', 'package.json', 'package-lock.json', 'iniciar_sistema.bat', 'README.md', '.txt'];
  const pastasProtegidas = [path.join(__dirname, 'docs'), path.join(__dirname, 'data')];
  
  const isArquivoSensivel = arquivosProtegidos.some(arq => filePath.endsWith(arq)) ||
                            pastasProtegidas.some(pasta => filePath.includes(pasta)) ||
                            (filePath.endsWith('.js') && !filePath.includes(path.join(__dirname, 'js')));

  if (isArquivoSensivel) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('🔒 Acesso bloqueado: Este arquivo é confidencial e pertence ao sistema interno.');
  }

  const extname = path.extname(filePath);
  let contentType = mimeTypes[extname] || 'application/octet-stream';

  fs.readFile(filePath, (error, content) => {
    if (error) {
      if (error.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Arquivo não encontrado: ' + rotaRequisitada);
      } else if (error.code === 'EISDIR') {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('🔒 Acesso restrito: Não é permitido navegar diretamente por pastas (ex: /uploads/).');
      } else {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Erro interno: ' + error.code);
      }
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content, 'utf-8');
    }
  });
});

server.listen(PORT, '0.0.0.0', () => {
  const urlGaleria = `http://localhost:${PORT}`;
  const urlCelular = NGROK_URL
    ? `${NGROK_URL}/mobile`
    : `http://${localIP}:${PORT}/mobile`;

  if (NGROK_URL) {
    console.log(`\n🌐 MODO NGROK ATIVADO! URL pública: ${NGROK_URL}`);
  }

  console.log(`\n🖥️  Galeria (Abra no PC): ${urlGaleria}`);
  console.log(`📱 Celular (Link direto): ${urlCelular}`);

  qrcode.toString(urlCelular, { type: 'terminal', small: true }, (err, qrcodeStr) => {
    if (err) {
      console.log(`\n📷 Acesse no celular: ${urlCelular}`);
    } else {
      console.log(`\n📷 QR Code gerado — escaneie para enviar fotos:\n`);
      console.log(qrcodeStr);
    }

    if (!NGROK_URL) {
      console.log(`\n💡 Dica: Se o QR Code acima não abrir no celular, feche este servidor (Ctrl+C) e inicie passando o link do ngrok.`);
      console.log(`Exemplo: node servidor.js https://seulink.ngrok-free.app`);
    }
  });
});
