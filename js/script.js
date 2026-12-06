// ── DADOS DE EXEMPLO ──────────────────────────────────────────────────────────
const EXEMPLOS = [
  {
    id: 'ex1',
    titulo: 'Suricato em momento de alerta na natureza',
    evento: 'fauna',
    desc: 'Registro de um suricato observando o horizonte ao ar livre, destacando a postura atenta e os detalhes da pelagem sob luz natural.',
    data: '2023-05-17',
    foto: 'assets/img/jacko-007-meerkat-10565263.jpg'
  },
  {
    id: 'ex2',
    titulo: 'Coruja em foco com olhar expressivo',
    evento: 'aves',
    desc: 'Fotografia aproximada de uma coruja em repouso, evidenciando a simetria das penas e a nitidez do olhar.',
    data: '2024-12-09',
    foto: 'assets/img/jacko-007-owl-10565317.jpg'
  },
  {
    id: 'ex3',
    titulo: 'Pisco-de-peito-ruivo pousado em galho',
    evento: 'aves',
    desc: 'Pequeno passaro silvestre registrado em meio a vegetacao, com destaque para a coloracao alaranjada no peito.',
    data: '2024-06-22',
    foto: 'assets/img/jacko-007-robin-10192621.jpg'
  },
  {
    id: 'ex4',
    titulo: 'Esquilo em busca de alimento no parque',
    evento: 'fauna',
    desc: 'Cena espontanea de um esquilo entre folhas e troncos, capturando a agilidade tipica da especie em seu habitat.',
    data: '2024-09-11',
    foto: 'assets/img/jacko-007-squirrel-10181440.jpg'
  },
  {
    id: 'ex5',
    titulo: 'Filhote de cisne explorando a margem',
    evento: 'natureza',
    desc: 'Registro delicado de um filhote de cisne proximo a agua, com iluminacao suave e fundo naturalmente desfocado.',
    data: '2025-07-27',
    foto: 'assets/img/jacko-007-swan-chick-10565280.jpg'
  },
  {
    id: 'ex6',
    titulo: 'Paisagem natural em ambiente silvestre',
    evento: 'natureza',
    desc: 'Registro de vegetacao e cenario natural ao ar livre, destacando cores e texturas da paisagem.',
    data: '2026-03-25',
    foto: 'assets/img/jacko-007-nature-10181438.jpg'
  },
];

// ── ESTADO ────────────────────────────────────────────────────────────────────
let filtroAtivo = 'todos';
let fotoBase64 = null;
let editandoId = null;  // null = novo, preenchido = editando

function getMemórias() {
  const salvas = localStorage.getItem('memorias_teatro');
  const usuario = salvas ? JSON.parse(salvas) : [];
  return [...EXEMPLOS, ...usuario];
}

function getUsuario() {
  const salvas = localStorage.getItem('memorias_teatro');
  return salvas ? JSON.parse(salvas) : [];
}

function salvarStorage(lista) {
  localStorage.setItem('memorias_teatro', JSON.stringify(lista));
}

// ── RENDERIZAR ────────────────────────────────────────────────────────────────
function renderizar(filtro = 'todos') {
  const galeria = document.getElementById('galeria');
  const todas = getMemórias();
  let exibir = filtro === 'todos' ? todas : todas.filter(m => m.evento === filtro);

  // Ordena por data - mais recente primeiro
  exibir = [...exibir].sort((a, b) => {
    const da = a.data || '0000-00-00';
    const db = b.data || '0000-00-00';
    return db.localeCompare(da);
  });

  const pendentes = exibir.filter(m => m.status === 'pendente');
  const btnPendentes = document.getElementById('btn-pendentes');
  if (btnPendentes) {
    document.getElementById('qtd-pendentes').textContent = pendentes.length;
    if (pendentes.length > 0) {
      btnPendentes.style.backgroundColor = '#E8530A'; // orange if there are pending
    } else {
      btnPendentes.style.backgroundColor = '#555'; // gray if 0
    }
  }

  exibir = exibir.filter(m => m.status !== 'pendente');

  document.getElementById('qtd-exibindo').textContent = exibir.length;

  if (exibir.length === 0) {
    galeria.innerHTML = `
      <div class="vazio">
        <div class="icone">🖼</div>
        <p>Nenhuma memória registrada ainda.</p>
      </div>`;
    return;
  }

  galeria.innerHTML = exibir.map((m, i) => `
    <div class="card" style="animation-delay:${i * 0.06}s">
      ${m.foto
        ? `<img class="card-img" src="${m.foto}" alt="${m.titulo}" onclick="verMemoria('${m.id}')">`
        : `<div class="card-img-placeholder" onclick="verMemoria('${m.id}')">
             <span>🖼</span>
             <small style="font-size:11px;letter-spacing:1px;text-transform:uppercase">Sem foto</small>
           </div>`
      }
      <div class="card-info">
        <p class="card-evento">${m.evento.charAt(0).toUpperCase() + m.evento.slice(1)}</p>
        <h3 class="card-titulo" onclick="verMemoria('${m.id}')">${m.titulo}</h3>
        <p class="card-desc">${m.desc.substring(0, 90)}${m.desc.length > 90 ? '...' : ''}</p>
        <div class="card-data">
          <span>📅</span>
          <span>${formatarData(m.data)}</span>
        </div>
        <div class="card-selo-area">
          <img src="${(m.tipo === 'institucional' || m.id.startsWith('ex')) ? 'assets/icon/selo_oficial.png' : 'assets/icon/selo_comunidade.png'}"
               alt="Selo" class="selo-img"
               title="${(m.tipo === 'institucional' || m.id.startsWith('ex')) ? 'Acervo Oficial' : 'Memória Compartilhada'}">
          <span class="selo-label">${(m.tipo === 'institucional' || m.id.startsWith('ex')) ? 'Acervo Oficial' : 'Memória Compartilhada'}</span>
        </div>
        ${!m.id.startsWith('ex') ? `
        <div class="card-acoes">
          <button class="card-editar-btn" onclick="editar('${m.id}')">✏ Editar</button>
          <button class="card-apagar-btn" onclick="apagar('${m.id}')">🗑 Apagar</button>
        </div>` : ''}
      </div>
    </div>
  `).join('');

  atualizarContadores();
  atualizarFiltros();
}

function formatarData(d) {
  if (!d) return '-';
  const [a, m, dia] = d.split('-');
  const meses = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  return `${dia} ${meses[parseInt(m)-1]} ${a}`;
}

function atualizarContadores() {
  const todas = getMemórias();
  const eventos = [...new Set(todas.map(m => m.evento))];
  document.getElementById('total-fotos').textContent = todas.length;
  document.getElementById('total-eventos').textContent = eventos.length;
}

function atualizarFiltros() {
  const todas = getMemórias();
  const eventos = [...new Set(todas.map(m => m.evento))];
  const div = document.getElementById('filtros');
  div.innerHTML = `<button class="filtro-btn ${filtroAtivo === 'todos' ? 'ativo' : ''}" onclick="filtrar('todos', this)">Todos</button>`;
  
  const datalist = document.getElementById('eventos-list-desk');
  if (datalist) datalist.innerHTML = '';

  eventos.forEach(ev => {
    const exibir = ev.charAt(0).toUpperCase() + ev.slice(1);
    div.innerHTML += `<button class="filtro-btn ${filtroAtivo === ev ? 'ativo' : ''}" onclick="filtrar('${ev}', this)">${exibir}</button>`;
    
    if (datalist) {
      const opt = document.createElement('option');
      opt.value = ev;
      datalist.appendChild(opt);
    }
  });
}

function filtrar(cat, btn) {
  filtroAtivo = cat;
  document.querySelectorAll('.filtro-btn').forEach(b => b.classList.remove('ativo'));
  btn.classList.add('ativo');
  renderizar(cat);
}

// ── MODAL ADICIONAR ───────────────────────────────────────────────────────────
function abrirModal() {
  document.getElementById('overlay-add').classList.add('aberto');
  document.getElementById('inp-data').valueAsDate = new Date();
}

function fecharModal() {
  document.getElementById('overlay-add').classList.remove('aberto');
  limparForm();
}

function limparForm() {
  editandoId = null;  // reseta ao fechar
  ['inp-titulo','inp-evento','inp-desc','inp-data'].forEach(id => {
    document.getElementById(id).value = '';
  });
  document.getElementById('preview-img').style.display = 'none';
  document.getElementById('upload-area').style.display = 'block';
  const btnAlt = document.getElementById('btn-alterar-foto');
  if (btnAlt) btnAlt.style.display = 'none';
  fotoBase64 = null;
}

function previewFoto(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    fotoBase64 = ev.target.result;
    document.getElementById('upload-area').style.display = 'none';
    const img = document.getElementById('preview-img');
    img.src = fotoBase64;
    img.style.display = 'block';
    document.getElementById('btn-alterar-foto').style.display = 'block';
  };
  reader.readAsDataURL(file);
}

function alterarFoto() {
  document.getElementById('upload-area').style.display = 'block';
  document.getElementById('preview-img').style.display = 'none';
  document.getElementById('btn-alterar-foto').style.display = 'none';
  fotoBase64 = null;
  document.getElementById('inp-foto').value = '';
}

function editar(id) {
  const m = getUsuario().find(x => x.id === id);
  if (!m) return;

  // preenche o modal com os dados atuais
  document.getElementById('inp-titulo').value = m.titulo;
  document.getElementById('inp-evento').value = m.evento;
  document.getElementById('inp-desc').value   = m.desc;
  document.getElementById('inp-data').value   = m.data;

  // restaura o tipo
  const tipoEl = document.querySelector(`input[name="tipo-pub"][value="${m.tipo || 'institucional'}"]`);
  if (tipoEl) tipoEl.checked = true;

  // se tinha foto, mostra o preview
  if (m.foto) {
    fotoBase64 = m.foto;
    const img = document.getElementById('preview-img');
    img.src = fotoBase64;
    img.style.display = 'block';
    document.getElementById('upload-area').style.display = 'none';
    document.getElementById('btn-alterar-foto').style.display = 'block';
  }

  editandoId = id;  // marca que é edição
  document.getElementById('overlay-add').classList.add('aberto');
}

function salvar() {
  const titulo = document.getElementById('inp-titulo').value.trim();
  const evento = document.getElementById('inp-evento').value.trim().toLowerCase();
  const desc   = document.getElementById('inp-desc').value.trim();
  const data   = document.getElementById('inp-data').value;
  const tipo   = document.querySelector('input[name="tipo-pub"]:checked').value;

  const lgpd = document.getElementById('chk-lgpd');
  if (!titulo || !evento) {
    alert('Preencha pelo menos o título e o evento.');
    return;
  }
  if (!desc) {
    alert('A descrição é obrigatória para registrar uma memória.');
    return;
  }
  if (!fotoBase64) {
    alert('É obrigatório anexar uma foto para registrar a memória.');
    return;
  }
  if (!lgpd.checked) {
    alert('Você precisa aceitar o Termo de Responsabilidade para enviar a foto.');
    return;
  }

  const nova = {
    id: 'u' + Date.now(),
    titulo, evento, tipo,
    desc: desc || 'Sem descrição.',
    data: data || new Date().toISOString().split('T')[0],
    foto: fotoBase64
  };

  const lista = getUsuario();

  if (editandoId) {
    // substitui o registro existente
    const index = lista.findIndex(m => m.id === editandoId);
    if (index !== -1) lista[index] = { ...nova, id: editandoId };
    editandoId = null;
  } else {
    // cria novo
    lista.push(nova);
  }

  salvarStorage(lista);
  fecharModal();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  renderizar(filtroAtivo);
}

async function apagar(id, pularConfirmacao = false) {
  if (!pularConfirmacao && !confirm('Apagar esta memória?')) return;
  
  // Apaga localmente
  const lista = getUsuario().filter(m => m.id !== id);
  salvarStorage(lista);
  renderizar(filtroAtivo);

  // Apaga no servidor (se estiver rodando via Node e for foto do celular)
  if (window.location.protocol !== 'file:') {
    try {
      await fetch(`/api/memorias/${id}`, { method: 'DELETE' });
    } catch (err) {
      console.error('Erro ao apagar no servidor', err);
    }
  }
}

// ── MODAL VISUALIZAR ──────────────────────────────────────────────────────────
function registrarView(id) {
  const views = JSON.parse(localStorage.getItem('memorias_views') || '{}');
  views[id] = (views[id] || 0) + 1;
  localStorage.setItem('memorias_views', JSON.stringify(views));
}

function verMemoria(id) {
  const m = getMemórias().find(x => x.id === id);
  if (!m) return;

  registrarView(id);

  const img = document.getElementById('ver-img');
  if (m.foto) {
    img.src = m.foto;
    img.style.display = 'block';
  } else {
    img.style.display = 'none';
  }

  document.getElementById('ver-evento').textContent = m.evento.charAt(0).toUpperCase() + m.evento.slice(1);
  document.getElementById('ver-titulo').textContent = m.titulo;
  document.getElementById('ver-desc').textContent = m.desc;
  document.getElementById('ver-data').textContent = '📅 ' + formatarData(m.data);

  document.getElementById('overlay-ver').classList.add('aberto');
}

function fecharVer(e) {
  if (e.target === document.getElementById('overlay-ver')) {
    document.getElementById('overlay-ver').classList.remove('aberto');
  }
}

function fecharVerBtn() {
  document.getElementById('overlay-ver').classList.remove('aberto');
}

// ── MOBILE INTEGRATION ────────────────────────────────────────────────────────
async function conectarCelular() {
  let ipUrl = 'http://localhost:5000/mobile';

  if (window.location.protocol !== 'file:') {
    try {
      // Usa /api/config para obter a URL correta (ngrok ou IP local)
      const res = await fetch('/api/config');
      if (res.ok) {
        const data = await res.json();
        ipUrl = data.mobileUrl;
      }
    } catch (err) {
      console.error('Erro ao buscar configuração do servidor', err);
      // Fallback para origem atual
      ipUrl = window.location.origin + '/mobile';
    }
  }

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(ipUrl)}`;
  document.getElementById('qr-img').src = qrUrl;
  document.getElementById('overlay-qr').classList.add('aberto');
}

function fecharQR() {
  document.getElementById('overlay-qr').classList.remove('aberto');
}

// ── POLLING DE MEMÓRIAS DO SERVIDOR ──────────────────────────────────────────
async function buscarMemoriasServidor() {
  try {
    // Só faz requisição se estiver em servidor http/https
    if (window.location.protocol === 'file:') return;
    
    const res = await fetch('/api/memorias');
    if (!res.ok) return;
    const remotas = await res.json();
    
    const locais = getUsuario();
    let teveNovo = false;
    
    for (const m of remotas) {
      // Normaliza o nome do evento para garantir que corresponda aos existentes
      if (m.evento) m.evento = m.evento.trim().toLowerCase();
      
      const idx = locais.findIndex(l => l.id === m.id);
      if (idx === -1) {
        locais.push(m);
        teveNovo = true;
      } else {
        // Atualiza status e normaliza evento de entradas existentes
        if (locais[idx].status !== m.status) {
          locais[idx].status = m.status;
          teveNovo = true;
        }
        if (locais[idx].evento !== m.evento) {
          locais[idx].evento = m.evento;
          teveNovo = true;
        }
      }
    }
    
    if (teveNovo) {
      salvarStorage(locais);
      renderizar(filtroAtivo);
    }
  } catch (err) {
    // ignorar falhas de rede
  }
}

// Inicia o polling a cada 3 segundos
setInterval(buscarMemoriasServidor, 3000);

// ── MODAL PENDENTES ──────────────────────────────────────────────────────────
function abrirPendentes() {
  document.getElementById('overlay-pendentes').classList.add('aberto');
  renderizarPendentes();
}

function fecharPendentes() {
  document.getElementById('overlay-pendentes').classList.remove('aberto');
}

function renderizarPendentes() {
  const pendentes = getUsuario().filter(m => m.status === 'pendente');
  const lista = document.getElementById('lista-pendentes');
  
  if (pendentes.length === 0) {
    lista.innerHTML = '<p>Nenhuma memória pendente.</p>';
    fecharPendentes();
    return;
  }

  lista.innerHTML = pendentes.map(m => `
    <div style="display:flex; gap:15px; background:#f9fafb; padding:15px; border-radius:8px; border:1px solid #e5e7eb; align-items:center;">
      <img src="${m.foto}" style="width:100px; height:100px; object-fit:cover; border-radius:4px;">
      <div style="flex:1;">
        <h4 style="margin:0 0 5px 0;">${m.titulo}</h4>
        <p style="margin:0 0 5px 0; font-size:14px; color:#6b7280;">Evento: ${m.evento} | Data: ${formatarData(m.data)}</p>
        <p style="margin:0; font-size:13px;">${m.desc}</p>
      </div>
      <div style="display:flex; flex-direction:column; gap:8px;">
        <button onclick="aprovarPendente('${m.id}')" style="background:#22c55e; color:white; border:none; padding:8px 12px; border-radius:4px; cursor:pointer;">Aprovar</button>
        <button onclick="recusarPendente('${m.id}')" style="background:#ef4444; color:white; border:none; padding:8px 12px; border-radius:4px; cursor:pointer;">Recusar</button>
      </div>
    </div>
  `).join('');
}

async function aprovarPendente(id) {
  const lista = getUsuario();
  const index = lista.findIndex(m => m.id === id);
  if (index !== -1) {
    lista[index].status = 'aprovado';
    salvarStorage(lista);
    renderizar(filtroAtivo);
    renderizarPendentes();
    
    if (window.location.protocol !== 'file:') {
      try {
        await fetch(`/api/memorias/${id}`, { method: 'PUT' });
      } catch (err) {
        console.error('Erro ao aprovar no servidor', err);
      }
    }
  }
}

async function recusarPendente(id) {
  if (!confirm('Deseja realmente recusar e apagar esta memória?')) return;
  await apagar(id, true);
  renderizarPendentes();
}

// ── INIT ──────────────────────────────────────────────────────────────────────
renderizar();
buscarMemoriasServidor();
