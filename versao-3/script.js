'use strict';

window.__siteReady = true;

// Só para ver o site no computador, sem servidor: "/pasta/" abre o index.html dela. No ar, nada muda.
if (location.protocol === 'file:') {
  document.querySelectorAll('a[href]').forEach((link) => {
    const local = link.getAttribute('href').match(/^(?![a-z]+:)([^#]*\/)(#.*)?$/);
    if (local) link.setAttribute('href', `${local[1]}index.html${local[2] || ''}`);
  });
}

const header = document.querySelector('.site-header');
const menu = document.querySelector('.menu');
const menuButton = document.querySelector('.menu-toggle');
const mobileLayout = window.matchMedia('(max-width: 63.99rem)');

/* ----------------------------------------------------------------------------
   Menu mobile
---------------------------------------------------------------------------- */

function setMenu(open) {
  menu.classList.toggle('is-open', open);
  header.classList.toggle('menu-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.querySelector('[data-menu-label]').textContent = open ? 'Fechar' : 'Menu';
}

if (menu && menuButton) {
  menuButton.hidden = false;
  menuButton.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
  menu.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
  mobileLayout.addEventListener('change', () => setMenu(false));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.classList.contains('is-open')) {
      setMenu(false);
      menuButton.focus();
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (menu.classList.contains('is-open') && !header.contains(event.target)) setMenu(false);
  });
}

/* ----------------------------------------------------------------------------
   Cabeçalho: muda de fundo depois que a página rola
---------------------------------------------------------------------------- */

let ticking = false;
function updateHeader() {
  header.classList.toggle('is-scrolled', window.scrollY > 24);
  ticking = false;
}
window.addEventListener('scroll', () => {
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(updateHeader);
  }
}, { passive: true });
updateHeader();

/* ----------------------------------------------------------------------------
   Link ativo no menu conforme a seção visível
---------------------------------------------------------------------------- */

const navLinks = menu ? [...menu.querySelectorAll('a[href^="#"]')] : [];
const sections = navLinks
  .map((link) => document.querySelector(link.getAttribute('href')))
  .filter(Boolean);

if ('IntersectionObserver' in window && sections.length) {
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((link) => {
        if (link.getAttribute('href') === `#${entry.target.id}`) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((section) => spy.observe(section));
  const top = document.querySelector('.hero');
  if (top) spy.observe(top); // no topo, nenhum item fica marcado
}

/* ----------------------------------------------------------------------------
   Revelação ao rolar — uma vez por elemento, atrasos decrescentes no grupo
---------------------------------------------------------------------------- */

const STAGGER = [0, 70, 130, 180, 220, 255, 285, 310, 330, 345];

document.querySelectorAll('[data-reveal-group]').forEach((group) => {
  [...group.children].forEach((child, index) => {
    child.style.setProperty('--delay', `${STAGGER[Math.min(index, STAGGER.length - 1)]}ms`);
  });
});

const revealTargets = document.querySelectorAll('[data-reveal], [data-reveal-group]');
if ('IntersectionObserver' in window) {
  const revealer = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      // Depois da entrada, o elemento volta às próprias transições (hover etc.).
      window.setTimeout(() => entry.target.classList.add('is-done'), 1300);
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  revealTargets.forEach((element) => revealer.observe(element));
} else {
  revealTargets.forEach((element) => element.classList.add('is-visible', 'is-done'));
}

/* ----------------------------------------------------------------------------
   CTA fixo no celular: aparece depois do hero, some na seção de contato
---------------------------------------------------------------------------- */

const mobileCta = document.querySelector('.mobile-cta');
const hero = document.querySelector('.hero');
const contact = document.querySelector('#contato');

if (mobileCta && hero && contact && 'IntersectionObserver' in window) {
  let heroVisible = true;
  let contactVisible = false;
  const updateCta = () => {
    const show = !heroVisible && !contactVisible;
    mobileCta.classList.toggle('is-visible', show);
    mobileCta.toggleAttribute('inert', !show);
  };
  mobileCta.toggleAttribute('inert', true);
  new IntersectionObserver(([entry]) => { heroVisible = entry.isIntersecting; updateCta(); }).observe(hero);
  new IntersectionObserver(([entry]) => { contactVisible = entry.isIntersecting; updateCta(); }).observe(contact);
}

/* ----------------------------------------------------------------------------
   V1: lista de serviços. Marca os itens e o link do WhatsApp já leva a lista.
---------------------------------------------------------------------------- */

const picker = document.querySelector('[data-picker]');
if (picker) {
  const boxes = [...picker.querySelectorAll('input[type="checkbox"]')];
  const summary = picker.querySelector('[data-picker-summary]');
  const send = picker.querySelector('[data-picker-send]');
  const emptyText = summary.textContent;
  const base = send.href.split('?')[0];
  const emptyHref = send.href;
  const update = () => {
    const chosen = boxes.filter((box) => box.checked).map((box) => box.value);
    summary.textContent = chosen.length ? chosen.join(', ') : emptyText;
    picker.classList.toggle('has-items', chosen.length > 0);
    send.href = chosen.length
      ? `${base}?text=${encodeURIComponent(`Olá, Ronaldo! Vim pelo site e preciso de:\n${chosen.map((item) => `- ${item}`).join('\n')}\n\nMinha cidade é: `)}`
      : emptyHref;
  };
  boxes.forEach((box) => box.addEventListener('change', update));
  update();
}

/* ----------------------------------------------------------------------------
   V2: o rolo repinta a parede na cor escolhida (e o site acompanha a cor)
---------------------------------------------------------------------------- */

const room = document.querySelector('[data-room]');
if (room) {
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const strips = [...room.querySelectorAll('[data-strip]')];
  const roller = room.querySelector('[data-roller]');
  const swatches = [...document.querySelectorAll('[data-wall]')];
  const colorName = document.querySelector('[data-wall-name]');
  const colorLink = document.querySelector('[data-wall-link]');
  const STROKE = 300;
  let running = [];
  let commit = null;

  // Termina na hora uma pintura em andamento, para o clique seguinte nunca esperar.
  const settle = () => {
    running.forEach((animation) => animation.cancel());
    running = [];
    if (commit) commit();
    commit = null;
  };

  const paint = (color) => {
    settle();
    commit = () => strips.forEach((strip) => {
      strip.querySelector('[data-old]').style.fill = color;
      strip.querySelector('[data-new]').style.visibility = 'hidden';
    });
    if (reduced.matches || !strips[0].animate) { settle(); return; }
    const path = [];
    strips.forEach((strip, index) => {
      const fresh = strip.querySelector('[data-new]');
      const down = index % 2 === 0;
      const x = Number(strip.dataset.x);
      const bottom = Number(strip.dataset.bottom);
      fresh.style.fill = color;
      fresh.style.visibility = 'visible';
      fresh.style.transformOrigin = down ? 'top' : 'bottom';
      running.push(fresh.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: STROKE, delay: index * STROKE, easing: 'cubic-bezier(.45, 0, .4, 1)', fill: 'both' }));
      path.push({ transform: `translate(${x}px, ${down ? 0 : bottom}px)`, offset: index / strips.length, easing: 'cubic-bezier(.45, 0, .4, 1)' });
      path.push({ transform: `translate(${x}px, ${down ? bottom : 0}px)`, offset: Math.min(1, (index + .999) / strips.length) });
    });
    path[path.length - 1].offset = 1;
    const roll = roller.animate(path, { duration: STROKE * strips.length });
    running.push(roll);
    roll.onfinish = settle;
  };

  const choose = (button, animate) => {
    swatches.forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
    ['wall', 'on-wall', 'accent'].forEach((name) => root.style.setProperty(`--${name}`, button.style.getPropertyValue(`--${name}`)));
    colorName.textContent = button.dataset.wall.toLowerCase();
    colorLink.href = `${colorLink.href.split('?')[0]}?text=${encodeURIComponent(`Olá, Ronaldo! Vim pelo site e quero pintar uma parede em um tom de ${button.dataset.wall.toLowerCase()}.`)}`;
    if (animate) paint(button.style.getPropertyValue('--wall').trim());
  };

  swatches.forEach((button) => button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') !== 'true') choose(button, true);
  }));
  // Entrada: a parede é pintada uma vez, na cor inicial.
  if (!reduced.matches) {
    strips.forEach((strip) => { strip.querySelector('[data-old]').style.fill = '#e3eae9'; });
    paint(getComputedStyle(root).getPropertyValue('--wall').trim());
  }
}

/* ----------------------------------------------------------------------------
   Carrossel de depoimentos: setas, pontos, volta contínua e troca automática.
   A faixa é uma rolagem nativa; para dar a volta, a lista é copiada antes e
   depois, e a posição volta para a lista do meio quando a rolagem para.
---------------------------------------------------------------------------- */

document.querySelectorAll('[data-carousel]').forEach((carousel) => {
  const track = carousel.querySelector('.quotes');
  const list = track.querySelector('ul');
  const originals = [...list.children];
  const count = originals.length;
  const bar = carousel.querySelector('.carousel-bar');
  const dots = [...bar.querySelectorAll('[data-dot]')];
  const play = bar.querySelector('[data-play]');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const INTERVAL = 7000;
  let cards = originals;
  let loop = false;
  let target = 0;
  let paused = calm.matches;
  let hovering = false;
  let touching = false;
  let inView = false;
  let timer = 0;
  let settleTimer = 0;

  const left = (card) => card.getBoundingClientRect().left - track.getBoundingClientRect().left + track.scrollLeft;
  const setWidth = () => left(cards[count]) - left(cards[0]);
  const position = (index) => {
    const card = cards[index];
    const centered = getComputedStyle(card).scrollSnapAlign.includes('center');
    const x = centered ? left(card) - (track.clientWidth - card.offsetWidth) / 2 : left(card);
    return Math.max(0, Math.min(x, track.scrollWidth - track.clientWidth));
  };
  const nearest = () => {
    const gaps = cards.map((card, index) => Math.abs(position(index) - track.scrollLeft));
    return gaps.indexOf(Math.min(...gaps));
  };
  const jump = (x) => {
    track.style.scrollSnapType = 'none';
    track.scrollTo({ left: x, behavior: 'instant' });
  };
  const mark = (index) => {
    const active = index % count;
    cards.forEach((card, i) => card.classList.toggle('is-active', i % count === active));
    dots.forEach((dot, i) => {
      if (i === active) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  };

  // Mantém o destino na lista do meio, sem mudar o que aparece na tela.
  const recenter = () => {
    if (!loop) return;
    const shift = target >= 2 * count ? -1 : target < count ? 1 : 0;
    if (!shift) return;
    jump(track.scrollLeft + shift * setWidth());
    target += shift * count;
  };
  const goTo = (index) => {
    target = index;
    mark(target);
    track.style.scrollSnapType = 'none';
    track.scrollTo({ left: position(target), behavior: calm.matches ? 'instant' : 'smooth' });
    settleSoon();
    schedule();
  };
  const step = (direction) => {
    recenter();
    goTo(loop ? target + direction : (target + direction + count) % count);
  };

  const settle = () => {
    if (touching) return;
    const index = nearest();
    if (Math.abs(position(index) - track.scrollLeft) > 3) return;
    target = index;
    mark(target);
    recenter();
    track.style.scrollSnapType = '';
  };
  const settleSoon = () => {
    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(settle, 160);
  };

  // Troca automática: espera enquanto a pessoa lê (mouse em cima, foco) ou a seção está fora da tela.
  const schedule = () => {
    window.clearInterval(timer);
    if (paused || bar.hidden) return;
    timer = window.setInterval(() => {
      if (!hovering && !touching && inView && !document.hidden && !carousel.querySelector(':focus-visible')) step(1);
    }, INTERVAL);
  };
  const setPaused = (value) => {
    paused = value;
    play.classList.toggle('is-paused', paused);
    play.setAttribute('aria-label', paused ? 'Ligar a troca automática' : 'Pausar a troca automática');
    schedule();
  };

  const build = () => {
    const current = target % count;
    list.querySelectorAll('[data-copy]').forEach((copy) => copy.remove());
    cards = originals;
    bar.hidden = track.scrollWidth - track.clientWidth < 8;
    // A volta contínua precisa de cartões suficientes para não repetir o mesmo na tela.
    const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
    const full = left(originals[count - 1]) + originals[count - 1].offsetWidth - left(originals[0]) + gap;
    loop = !bar.hidden && count > 2 && full - gap > track.clientWidth + 1;
    if (loop) {
      const copies = () => originals.map((card) => {
        const copy = card.cloneNode(true);
        copy.dataset.copy = '';
        copy.setAttribute('aria-hidden', 'true');
        return copy;
      });
      list.prepend(...copies());
      list.append(...copies());
      cards = [...list.children];
    }
    target = loop ? count + current : current;
    jump(position(target));
    mark(target);
    track.style.scrollSnapType = '';
    schedule();
  };

  bar.querySelector('[data-prev]').addEventListener('click', () => step(-1));
  bar.querySelector('[data-next]').addEventListener('click', () => step(1));
  dots.forEach((dot, index) => dot.addEventListener('click', () => {
    recenter();
    goTo(loop ? count + index : index);
  }));
  play.addEventListener('click', () => setPaused(!paused));
  track.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    step(event.key === 'ArrowRight' ? 1 : -1);
  });
  track.addEventListener('scroll', settleSoon, { passive: true });
  track.addEventListener('touchstart', () => { touching = true; track.style.scrollSnapType = ''; }, { passive: true });
  ['touchend', 'touchcancel'].forEach((type) => track.addEventListener(type, () => { touching = false; settleSoon(); schedule(); }, { passive: true }));
  track.addEventListener('wheel', () => { track.style.scrollSnapType = ''; }, { passive: true });
  carousel.addEventListener('pointerenter', (event) => { hovering = event.pointerType === 'mouse'; });
  carousel.addEventListener('pointerleave', () => { hovering = false; schedule(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; schedule(); }, { threshold: 0.5 }).observe(track);
  }
  let width = 0;
  const onResize = () => {
    if (track.clientWidth === width) return;
    width = track.clientWidth;
    build();
  };
  window.addEventListener('resize', onResize);
  setPaused(paused);
  onResize();
});

/* ----------------------------------------------------------------------------
   Ano no rodapé
---------------------------------------------------------------------------- */

document.querySelectorAll('[data-year]').forEach((element) => {
  element.textContent = String(new Date().getFullYear());
});
