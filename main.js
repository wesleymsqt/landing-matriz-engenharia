/* =========================================================
   Matriz Engenharia · orquestração da página
   Three.js (cena) + GSAP/ScrollTrigger (timelines) + Lenis (scroll)
   ========================================================= */
import { createMarkScene } from './scene.js';

/* ---------- Configuração (troque aqui) ---------- */
const CONFIG = {
  // Link de mensagem do WhatsApp Business que está na bio do Instagram
  whatsappLink: 'https://wa.me/message/7XLHPWGN372PL1',
  // Número com DDI + DDD, só dígitos (ex.: '5588994242xxx'). Com ele preenchido,
  // os botões abrem o WhatsApp já com a mensagem escrita e o número aparece no site.
  whatsapp: '',
  instagram: 'https://www.instagram.com/matrizengenhari/',
  // true depois de colocar as fotos reais em assets/fotos/ (nomes no README)
  photos: false,
};

const { gsap, ScrollTrigger, Lenis } = window;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = window.matchMedia('(max-width: 768px)').matches;
const lowPower = (navigator.hardwareConcurrency || 8) <= 4;

const cleanups = [];
const on = (target, type, fn, opts) => {
  target.addEventListener(type, fn, opts);
  cleanups.push(() => target.removeEventListener(type, fn, opts));
};

/* ---------- Links: WhatsApp e Instagram ---------- */
const hasNumber = /^\d{12,13}$/.test(CONFIG.whatsapp);
// Com número: mensagem pronta. Sem número: o link curto da bio (não aceita texto).
const waLink = (msg) => (hasNumber
  ? `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`
  : CONFIG.whatsappLink);
const external = (a, href) => { a.href = href; a.target = '_blank'; a.rel = 'noopener'; };
document.querySelectorAll('[data-whatsapp]').forEach((a) => external(a, waLink(a.dataset.whatsapp)));
document.querySelectorAll('[data-link]').forEach((a) => {
  const href = CONFIG[a.dataset.link];
  if (href) external(a, href);
});
if (hasNumber) {
  // 55 88 99424-xxxx → (88) 99424-xxxx
  const d = CONFIG.whatsapp.replace(/^55/, '');
  const phone = `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
  document.querySelectorAll('[data-phone]').forEach((el) => { el.textContent = `WhatsApp ${phone}`; });
}

/* ---------- Fotos reais (opcional) por cima das ilustrações ---------- */
if (CONFIG.photos) {
  document.querySelectorAll('[data-photo]').forEach((box) => {
    const img = new Image();
    img.loading = 'lazy';
    img.decoding = 'async';
    img.alt = box.dataset.alt || '';
    img.onload = () => box.querySelector('.wk__art')?.remove();
    img.onerror = () => img.remove();
    img.src = box.dataset.photo;
    box.prepend(img);
  });
}

/* ---------- Cena 3D ---------- */
let scene3d = null;
const canvas = document.getElementById('scene');
try {
  scene3d = createMarkScene(canvas, { isMobile, lowPower, reducedMotion });
} catch (err) {
  console.warn('WebGL indisponível, usando a marca estática.', err);
  document.body.classList.add('no-webgl');
  canvas.remove();
}

/* ---------- Lenis + ScrollTrigger (um único loop: ticker do GSAP) ---------- */
gsap.registerPlugin(ScrollTrigger);
let lenis = null;
if (!reducedMotion) {
  lenis = new Lenis({ duration: 1.15, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
}

let heroVisible = true;
let pageVisible = !document.hidden;
let needsRender = true;

const tick = (time, deltaTime) => {
  lenis?.raf(time * 1000);
  if (!scene3d || !heroVisible || !pageVisible) return;
  if (reducedMotion && !needsRender) return; // render sob demanda
  scene3d.render(Math.min(deltaTime / 1000, 0.05));
  needsRender = false;
};
gsap.ticker.add(tick);
gsap.ticker.lagSmoothing(0);
cleanups.push(() => gsap.ticker.remove(tick));

on(document, 'visibilitychange', () => { pageVisible = !document.hidden; });

const hero = document.getElementById('hero');
const heroObserver = new IntersectionObserver(([entry]) => {
  heroVisible = entry.isIntersecting;
}, { threshold: 0 });
heroObserver.observe(hero);
cleanups.push(() => heroObserver.disconnect());

let resizeRaf;
on(window, 'resize', () => {
  cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(() => {
    scene3d?.resize();
    needsRender = true;
  });
});

// A marca e a luz seguem o cursor (ou o dedo); um clique no hero solta um arco
if (!reducedMotion) {
  const onPointer = (e) => {
    if (!heroVisible) return;
    scene3d?.setPointer((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
  };
  on(window, 'pointermove', onPointer, { passive: true });
  on(hero, 'pointerdown', (e) => {
    onPointer(e);
    if (!e.target.closest('a, button')) scene3d?.fireArc(1.2);
  }, { passive: true });
  on(document.documentElement, 'pointerleave', () => scene3d?.setPointer(0, 0));
}

/* ---------- Header e botão flutuante ---------- */
const header = document.querySelector('.site-header');
const waFloat = document.querySelector('.wa-float');
const contato = document.getElementById('contato');
const onScrollHeader = () => {
  header.classList.toggle('is-scrolled', window.scrollY > 40);
  const r = contato.getBoundingClientRect();
  waFloat.classList.toggle('is-hidden', window.scrollY < window.innerHeight * 0.6 || (r.top < window.innerHeight && r.bottom > 0));
};
on(window, 'scroll', onScrollHeader, { passive: true });
onScrollHeader();

/* ---------- Âncoras com Lenis ---------- */
document.querySelectorAll('a[href^="#"]').forEach((a) => {
  on(a, 'click', (e) => {
    if (a.target === '_blank') return; // já virou link externo
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const el = document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(el, { offset: id === '#topo' ? 0 : -50 });
    else el.scrollIntoView();
    if (id !== '#topo') history.replaceState(null, '', id);
  });
});

/* ---------- Brilho que segue o cursor nos cards de serviço ---------- */
document.querySelectorAll('.sv').forEach((card) => {
  on(card, 'pointermove', (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
    card.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
  }, { passive: true });
});

/* ---------- Medidor de fator de potência (Grupo A) ---------- */
const needle = document.querySelector('.gauge__needle');
const pfOut = document.querySelector('[data-pf]');
const pfState = document.querySelector('[data-pf-state]');
// Escala de 0,70 (-90°) a 1,00 (+90°)
const setPF = (pf) => {
  const deg = ((pf - 0.7) / 0.3) * 180 - 90;
  needle.setAttribute('transform', `rotate(${deg.toFixed(2)} 160 170)`);
  pfOut.textContent = pf.toFixed(2).replace('.', ',');
  const ok = pf >= 0.92;
  pfState.textContent = ok ? 'Sem cobrança de reativos' : 'Cobrança de reativos';
  pfState.classList.toggle('is-ok', ok);
};
const pf = { v: 0.74 };
setPF(reducedMotion ? 0.96 : pf.v);

/* ---------- Linha do processo e mapa ---------- */
const wireLive = document.querySelector('.wire__live');
const steps = [...document.querySelectorAll('.step')];
const route = document.querySelector('.map__route');
const prepDraw = (path) => {
  const len = path.getTotalLength();
  path.style.strokeDasharray = `${len} ${len}`;
  path.style.strokeDashoffset = reducedMotion ? 0 : len;
  return len;
};
prepDraw(wireLive);
prepDraw(route);

/* ---------- Animações ---------- */
if (reducedMotion) {
  steps.forEach((s) => s.classList.add('is-on'));
} else {
  // Intro: as duas peças da marca se encaixam e o texto aparece
  if (scene3d) {
    scene3d.rig.intro = 1;
    gsap.to(scene3d.rig, { intro: 0, duration: 2.2, ease: 'power3.inOut', delay: 0.15 });
  }
  gsap.from('.hero__content > *', { y: 36, opacity: 0, duration: 1.1, ease: 'power3.out', stagger: 0.09, delay: 0.2 });
  gsap.from('.hero__perks li, .hero__hint', { y: 20, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, delay: 0.8 });

  // Scroll do hero: a marca gira e sobe, os pulsos aceleram, o texto sai
  ScrollTrigger.create({
    trigger: hero,
    start: 'top top',
    end: 'bottom top',
    scrub: true,
    onUpdate: (self) => scene3d?.setScroll(self.progress),
  });
  gsap.to('.hero__inner', {
    yPercent: -18, opacity: 0, ease: 'none',
    scrollTrigger: { trigger: hero, start: 'top top', end: '70% top', scrub: true },
  });

  // Revelação em lote
  gsap.set('[data-reveal]', { opacity: 0, y: 34 });
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%',
    once: true,
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, overwrite: true }),
  });

  // Serviços entram em cascata
  gsap.from('.sv', {
    y: 50, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.06, clearProps: 'transform,opacity',
    scrollTrigger: { trigger: '.sv-grid', start: 'top 85%', once: true },
  });

  // Ponteiro do fator de potência sobe até passar de 0,92
  gsap.to(pf, {
    v: 0.96, ease: 'none', onUpdate: () => setPF(pf.v),
    scrollTrigger: { trigger: '.gauge', start: 'top 80%', end: 'bottom 45%', scrub: 0.6 },
  });

  // Energia correndo pelo "diagrama unifilar" do processo
  gsap.to(wireLive, {
    strokeDashoffset: 0, ease: 'none',
    scrollTrigger: {
      trigger: '.steps', start: 'top 80%', end: 'bottom 60%', scrub: true,
      onUpdate: (self) => {
        steps.forEach((s, i) => s.classList.toggle('is-on', self.progress >= i / steps.length + 0.02 || (i === 0 && self.progress > 0.01)));
      },
    },
  });

  // Rota Ubajara → Sobral desenhada no mapa
  gsap.to(route, {
    strokeDashoffset: 0, ease: 'none',
    scrollTrigger: { trigger: '.map', start: 'top 80%', end: 'bottom 55%', scrub: true },
  });

  // Ilustrações das obras com leve parallax
  gsap.utils.toArray('.wk__art').forEach((art) => {
    gsap.fromTo(art, { yPercent: 5 }, {
      yPercent: -5, ease: 'none',
      scrollTrigger: { trigger: art.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });
}

/* ---------- Formulário → WhatsApp ---------- */
const form = document.getElementById('quote-form');
on(form, 'submit', (e) => {
  e.preventDefault();
  const fd = new FormData(form);
  const nome = String(fd.get('nome') || '').trim();
  const input = form.elements.nome;
  const note = form.querySelector('.form-note');
  const valid = nome.length > 1;
  input.setAttribute('aria-invalid', String(!valid));
  if (!valid) {
    input.focus();
    note.textContent = 'Informe seu nome para continuar.';
    return;
  }
  const lines = [
    `Olá! Meu nome é ${nome} e gostaria de um orçamento.`,
    `Serviço: ${fd.get('servico')}`,
    `Imóvel: ${fd.get('imovel')}`,
    `Cidade: ${fd.get('cidade')}`,
  ];
  const detalhes = String(fd.get('detalhes') || '').trim();
  if (detalhes) lines.push(`Detalhes: ${detalhes}`);
  const msg = lines.join('\n');

  if (hasNumber) {
    window.open(waLink(msg), '_blank', 'noopener');
    note.textContent = 'Abrimos o WhatsApp em uma nova aba. É só enviar a mensagem.';
    return;
  }
  // O link curto da bio não leva texto: copiamos a mensagem para o visitante colar
  const copied = navigator.clipboard
    ? navigator.clipboard.writeText(msg)
    : Promise.reject(new Error('clipboard indisponível'));
  window.open(CONFIG.whatsappLink, '_blank', 'noopener');
  copied
    .then(() => { note.textContent = 'Mensagem copiada! No WhatsApp, é só colar e enviar.'; })
    .catch(() => { note.textContent = 'Abrimos o WhatsApp. Conte lá o serviço, o tipo de imóvel e a cidade.'; });
});

document.getElementById('year').textContent = new Date().getFullYear();

/* ---------- Limpeza ao sair da página ---------- */
function destroy() {
  ScrollTrigger.getAll().forEach((t) => t.kill());
  gsap.killTweensOf('*');
  lenis?.destroy();
  cleanups.forEach((fn) => fn());
  scene3d?.dispose();
  scene3d = null;
}
on(window, 'pagehide', (e) => { if (!e.persisted) destroy(); });

// Exposto para depuração no console
window.__matriz = { destroy };
