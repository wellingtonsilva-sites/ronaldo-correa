// Só para abrir o site com dois cliques no computador: ali a pasta não abre o index.html sozinha.
if (location.protocol === 'file:') {
  document.querySelectorAll('a[href]').forEach((a) => {
    if (a.protocol === 'file:' && a.pathname.endsWith('/')) a.pathname += 'index.html';
  });
}

// Monta a mensagem do WhatsApp conforme o visitante marca os serviços e preenche o pedido.
const form = document.querySelector('#pedido');
if (form) {
  const link = document.querySelector('#enviar');
  const previa = document.querySelector('#mensagem');
  const base = link.href.split('?')[0];
  const lista = new Intl.ListFormat('pt-BR', { type: 'conjunction' });
  const montar = () => {
    const v = (id) => form.querySelector('#' + id).value.trim();
    const itens = [...form.querySelectorAll('[name=servico]:checked')].map((i) => i.value);
    let msg = 'Olá, Ronaldo! ';
    if (v('nome')) msg += `Meu nome é ${v('nome')}. `;
    msg += itens.length ? `Quero um orçamento de ${lista.format(itens)}` : 'Quero um orçamento';
    msg += ` em ${v('cidade')}${v('bairro') ? `, ${v('bairro')}` : ''}.`;
    if (v('detalhe')) msg += `\n\n${v('detalhe')}`;
    previa.textContent = msg;
    link.href = `${base}?text=${encodeURIComponent(msg)}`;
  };
  form.addEventListener('input', montar);
  form.addEventListener('submit', (e) => { e.preventDefault(); link.click(); });
  montar();
}

// Planta da casa: o cômodo escolhido acende na planta e mostra os pedidos mais comuns.
const planta = document.querySelector('.planta');
if (planta) {
  const abas = [...document.querySelectorAll('.abas [role=tab]')];
  const areas = [...planta.querySelectorAll('.q')];
  const abrir = (comodo) => {
    planta.dataset.ativo = comodo;
    areas.forEach((a) => a.classList.toggle('on', a.dataset.comodo === comodo));
    abas.forEach((aba) => {
      const ativa = aba.dataset.comodo === comodo;
      aba.setAttribute('aria-selected', ativa);
      aba.tabIndex = ativa ? 0 : -1;
      document.getElementById(aba.getAttribute('aria-controls')).hidden = !ativa;
    });
  };
  areas.forEach((a) => a.addEventListener('click', () => abrir(a.dataset.comodo)));
  abas.forEach((aba, i) => {
    aba.addEventListener('click', () => abrir(aba.dataset.comodo));
    aba.addEventListener('keydown', (e) => {
      const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!passo) return;
      e.preventDefault();
      const nova = abas[(i + passo + abas.length) % abas.length];
      abrir(nova.dataset.comodo);
      nova.focus();
    });
  });
  abrir(planta.dataset.ativo);
}

// Fecha o menu do celular ao escolher um item, clicar fora ou apertar Esc.
const menu = document.querySelector('.menu');
if (menu) {
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.open = false; });
  document.addEventListener('click', (e) => { if (!menu.contains(e.target)) menu.open = false; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') menu.open = false; });
}

// A barra fixa some quando já existe um botão do WhatsApp na tela.
const barra = document.querySelector('.barra');
if (barra && 'IntersectionObserver' in window) {
  const visiveis = new Set();
  const obs = new IntersectionObserver((itens) => {
    itens.forEach((i) => (i.isIntersecting ? visiveis.add(i.target) : visiveis.delete(i.target)));
    barra.classList.toggle('some', visiveis.size > 0);
  });
  document.querySelectorAll('main .btn, #pedido').forEach((el) => obs.observe(el));
}

// Depoimentos: as setas andam um cartão por vez. Com o dedo, a rolagem é a do próprio navegador.
const carrossel = document.querySelector('[data-carrossel]');
if (carrossel) {
  const trilho = carrossel.querySelector('.trilho');
  const controles = carrossel.querySelector('.controles');
  const [ant, prox] = controles.querySelectorAll('button');
  const progresso = controles.querySelector('.barra-dep span');
  const cartoes = trilho.children;
  const maximo = () => trilho.scrollWidth - trilho.clientWidth;
  let destino = null;
  let espera;
  const atualizar = () => {
    controles.hidden = maximo() <= 1;
    ant.setAttribute('aria-disabled', trilho.scrollLeft <= 2);
    prox.setAttribute('aria-disabled', trilho.scrollLeft >= maximo() - 2);
    progresso.style.transform = `scaleX(${Math.min(1, (trilho.scrollLeft + trilho.clientWidth) / trilho.scrollWidth)})`;
  };
  const aguardar = () => {
    clearTimeout(espera);
    espera = setTimeout(() => { destino = null; }, 180);
  };
  const andar = (sentido) => {
    if (cartoes.length < 2) return;
    const passo = cartoes[1].offsetLeft - cartoes[0].offsetLeft;
    const ultimo = Math.max(1, Math.ceil((maximo() - 2) / passo));
    const noFim = destino === null && trilho.scrollLeft >= maximo() - 2;
    const atual = noFim ? ultimo : destino ?? Math.round(trilho.scrollLeft / passo);
    destino = Math.min(ultimo, Math.max(0, atual + sentido));
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
    trilho.scrollTo({ left: Math.min(maximo(), destino * passo), behavior: calmo ? 'auto' : 'smooth' });
    aguardar();
  };
  ant.addEventListener('click', () => andar(-1));
  prox.addEventListener('click', () => andar(1));
  trilho.addEventListener('scroll', () => { aguardar(); atualizar(); }, { passive: true });
  window.addEventListener('resize', atualizar);
  atualizar();
}
