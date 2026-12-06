// ── DASHBOARD MODULE ──────────────────────────────────────────────────────────
// Compativel com: navegador via http (Node.js) e file:// (pywebview)

let graficoEventos = null;

// ── ABRIR / FECHAR ────────────────────────────────────────────────────────────
function abrirDashboard() {
  document.getElementById('overlay-dashboard').classList.add('aberto');
  renderizarDashboard();
}

function fecharDashboard() {
  document.getElementById('overlay-dashboard').classList.remove('aberto');
}

// ── COLETAR DADOS ─────────────────────────────────────────────────────────────
function coletarDados() {
  const todas = typeof getMemórias === 'function' ? getMemórias() : [];

  const total = todas.length;
  const oficiais = todas.filter(m =>
    m.tipo === 'institucional' || (m.id && m.id.startsWith('ex'))
  ).length;
  const comunidade = total - oficiais;
  const mobile = todas.filter(m => m.id && m.id.startsWith('mobile_')).length;

  // Por evento
  const eventoMap = {};
  todas.forEach(m => {
    const ev = (m.evento || 'Sem categoria').trim();
    eventoMap[ev] = (eventoMap[ev] || 0) + 1;
  });

  // Por mes (para o PDF)
  const mesesNome = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  const mesMap = {};
  todas.forEach(m => {
    if (m.data) {
      const [ano, mes] = m.data.split('-');
      const chave = `${mesesNome[parseInt(mes) - 1]}/${ano}`;
      mesMap[chave] = (mesMap[chave] || 0) + 1;
    }
  });
  const mesesOrdenados = Object.entries(mesMap).sort((a, b) => {
    const parse = str => {
      const [m, y] = str.split('/');
      return new Date(`${y}-${String(mesesNome.indexOf(m) + 1).padStart(2,'0')}-01`);
    };
    return parse(a[0]) - parse(b[0]);
  });

  const viewsStr = localStorage.getItem('memorias_views');
  const viewsData = viewsStr ? JSON.parse(viewsStr) : {};
  let totalViews = 0;
  
  const memoriesWithViews = todas.map(m => {
    const v = viewsData[m.id] || 0;
    totalViews += v;
    return { ...m, views: v };
  });

  // Top 3 mais visitadas
  const top3 = [...memoriesWithViews].sort((a, b) => b.views - a.views).slice(0, 3);

  // Engajamento = (Total de Visualizações / Total de Memórias) * 100
  // Ou podemos usar média de visualizações por foto
  const engajamento = total > 0 ? ((totalViews / total) * 100).toFixed(1) : 0;

  return { total, oficiais, comunidade, mobile, eventoMap, mesesOrdenados, todas, totalViews, engajamento, top3 };
}

// ── RENDERIZAR DASHBOARD ──────────────────────────────────────────────────────
function renderizarDashboard() {
  const d = coletarDados();

  document.getElementById('db-total').textContent = d.total;
  document.getElementById('db-oficiais').textContent = d.oficiais;
  document.getElementById('db-comunidade').textContent = d.comunidade;
  document.getElementById('db-mobile').textContent = d.mobile;
  
  if (document.getElementById('db-views')) {
    document.getElementById('db-views').textContent = d.totalViews;
    document.getElementById('db-engajamento').textContent = d.engajamento + '%';
  }

  const listaTop = document.getElementById('lista-top-memorias');
  if (listaTop) {
    if (d.top3.length > 0 && d.top3[0].views > 0) {
      listaTop.innerHTML = d.top3.filter(m => m.views > 0).map((m, i) => `
        <div style="display:flex; align-items:center; gap:10px; background:#f9fafb; padding:10px; border-radius:6px; border:1px solid #e5e7eb;">
          <div style="font-size:18px; font-weight:bold; color:#1F5A96; width:20px; text-align:center;">${i+1}º</div>
          <img src="${m.foto}" style="width:40px; height:40px; object-fit:cover; border-radius:4px;">
          <div style="flex:1; min-width:0; overflow:hidden;">
            <p style="margin:0; font-size:13px; font-weight:600; white-space:nowrap; text-overflow:ellipsis; overflow:hidden;">${m.titulo || 'Sem título'}</p>
            <p style="margin:0; font-size:11px; color:#6b7280;">${m.views} cliques</p>
          </div>
        </div>
      `).join('');
    } else {
      listaTop.innerHTML = '<p style="font-size:13px; color:#6b7280;">Nenhuma visualização registrada ainda.</p>';
    }
  }

  // Grafico de barras por categoria
  const ctx = document.getElementById('chart-eventos').getContext('2d');
  if (graficoEventos) graficoEventos.destroy();

  const labels = Object.keys(d.eventoMap).map(e => capitalize(e));
  const values = Object.values(d.eventoMap);

  graficoEventos = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Memorias',
        data: values,
        backgroundColor: labels.map((_, i) =>
          i % 2 === 0 ? 'rgba(31,90,150,0.8)' : 'rgba(232,83,10,0.75)'
        ),
        borderWidth: 0,
        borderRadius: 5,
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { stepSize: 1, font: { size: 11 } },
          grid: { color: 'rgba(0,0,0,0.05)' }
        },
        x: {
          ticks: { font: { size: 11 } },
          grid: { display: false }
        }
      }
    }
  });
}

// ── GERAR PDF ─────────────────────────────────────────────────────────────────
async function gerarRelatorioPDF() {
  const btn = document.getElementById('btn-gerar-pdf');
  btn.textContent = 'Gerando...';
  btn.disabled = true;

  try {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const d = coletarDados();
    const dataHoje = new Date().toLocaleDateString('pt-BR', {
      day: '2-digit', month: 'long', year: 'numeric'
    });

    const W = 210;
    const M = 18; // margem
    let y = 0;

    // ── CAPA ──
    doc.setFillColor(31, 90, 150);
    doc.rect(0, 0, W, 55, 'F');
    doc.setFillColor(232, 83, 10);
    doc.rect(0, 52, W, 3, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.text('Memorias que Transformam', M, 25);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('Arquivo Visual do SESC/SENAC', M, 34);
    doc.setFontSize(8);
    doc.text(`Relatorio gerado em ${dataHoje}`, M, 43);
    y = 70;

    // ── RESUMO ──
    secaoPDF(doc, 'Resumo', M, y);
    y += 10;

    const kpis = [
      ['Total de Memorias', d.total],
      ['Acervo Oficial', d.oficiais],
      ['Memoria Compartilhada', d.comunidade],
      ['Enviadas pelo Celular (QR)', d.mobile],
      ['Categorias / Eventos', Object.keys(d.eventoMap).length],
    ];

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    kpis.forEach(([label, valor], i) => {
      fileiraPDF(doc, label, String(valor), M, y, W, i);
      y += 10;
    });

    // ── POR CATEGORIA ──
    y += 8;
    if (y > 250) { doc.addPage(); y = 20; }
    secaoPDF(doc, 'Por Categoria', M, y);
    y += 10;

    const entradas = Object.entries(d.eventoMap).sort((a, b) => b[1] - a[1]);
    entradas.forEach(([ev, qtd], i) => {
      if (y > 270) { doc.addPage(); y = 20; }
      const pct = d.total > 0 ? ((qtd / d.total) * 100).toFixed(1) : '0.0';
      fileiraPDF(doc, capitalize(ev), `${qtd} (${pct}%)`, M, y, W, i, true);
      y += 10;
    });

    // ── CRONOLOGIA ──
    if (d.mesesOrdenados.length > 0) {
      y += 8;
      if (y > 250) { doc.addPage(); y = 20; }
      secaoPDF(doc, 'Cronologia por Mes', M, y);
      y += 10;
      d.mesesOrdenados.forEach(([mes, qtd], i) => {
        if (y > 270) { doc.addPage(); y = 20; }
        fileiraPDF(doc, mes, String(qtd), M, y, W, i);
        y += 10;
      });
    }

    // ── LISTA COMPLETA ──
    y += 8;
    if (y > 240) { doc.addPage(); y = 20; }
    secaoPDF(doc, 'Lista Completa', M, y);
    y += 10;

    const cabecalho = () => {
      doc.setFillColor(31, 90, 150);
      doc.rect(M - 2, y - 5, W - (M * 2) + 4, 9, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text('#', M, y);
      doc.text('Titulo', M + 8, y);
      doc.text('Evento', M + 90, y);
      doc.text('Data', M + 128, y);
      doc.text('Tipo', M + 152, y);
      y += 10;
      doc.setFont('helvetica', 'normal');
    };
    cabecalho();

    const lista = [...d.todas].sort((a, b) => (b.data || '').localeCompare(a.data || ''));
    lista.forEach((m, i) => {
      if (y > 275) { doc.addPage(); y = 20; cabecalho(); }
      const bg = i % 2 === 0 ? [240, 246, 255] : [255, 255, 255];
      doc.setFillColor(...bg);
      doc.rect(M - 2, y - 5, W - (M * 2) + 4, 9, 'F');
      doc.setFontSize(8);
      doc.setTextColor(50, 50, 50);
      doc.text(String(i + 1), M, y);
      doc.text((m.titulo || 'Sem titulo').substring(0, 42), M + 8, y);
      doc.text(capitalize((m.evento || '-').substring(0, 20)), M + 90, y);
      doc.text(fmtData(m.data), M + 128, y);

      const isMobile = m.id && m.id.startsWith('mobile_');
      const isOficial = m.tipo === 'institucional' || (m.id && m.id.startsWith('ex'));
      const tipo = isOficial ? 'Oficial' : isMobile ? 'Mobile' : 'Comunidade';
      doc.setTextColor(isMobile ? 232 : 31, isMobile ? 83 : 90, isMobile ? 10 : 150);
      doc.setFont('helvetica', 'bold');
      doc.text(tipo, M + 152, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(50, 50, 50);
      y += 9;
    });

    // ── RODAPE ──
    const totalPgs = doc.internal.getNumberOfPages();
    for (let p = 1; p <= totalPgs; p++) {
      doc.setPage(p);
      doc.setFillColor(31, 90, 150);
      doc.rect(0, 287, W, 10, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.text('Memórias que Transformam', M, 293);
      doc.text(`${p} / ${totalPgs}`, W - M, 293, { align: 'right' });
    }

    doc.save(`relatorio_memorias_${new Date().toISOString().slice(0,10)}.pdf`);

  } catch (err) {
    console.error('Erro ao gerar PDF:', err);
    alert('Erro ao gerar PDF. Verifique o console.');
  } finally {
    btn.textContent = '📄 Gerar PDF';
    btn.disabled = false;
  }
}

// ── HELPERS PDF ───────────────────────────────────────────────────────────────
function secaoPDF(doc, titulo, M, y) {
  doc.setTextColor(31, 90, 150);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(titulo, M, y);
  doc.setDrawColor(31, 90, 150);
  doc.setLineWidth(0.3);
  doc.line(M, y + 2, 210 - M, y + 2);
}

function fileiraPDF(doc, label, valor, M, y, W, i, laranja = false) {
  const bg = i % 2 === 0 ? [240, 246, 255] : [255, 255, 255];
  doc.setFillColor(...bg);
  doc.rect(M - 2, y - 5, W - (M * 2) + 4, 9, 'F');
  doc.setTextColor(50, 50, 50);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(label, M, y);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(laranja ? 232 : 31, laranja ? 83 : 90, laranja ? 10 : 150);
  doc.text(valor, W - M, y, { align: 'right' });
}

function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function fmtData(d) {
  if (!d) return '-';
  const [a, m, dia] = d.split('-');
  const meses = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  return `${dia} ${meses[parseInt(m) - 1]} ${a}`;
}
