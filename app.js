import { projects, skills, i18n } from './data.js';
import { parseProjectHash, projectHash } from './route.js';
import { searchProjects } from './search.js';

const LANGS = Object.keys(i18n);
const DEFAULT_LANG = 'uz';
const root = document.documentElement;
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
// Same breakpoint as the phone layout in styles.css.
const phoneQuery = window.matchMedia('(max-width: 540px)');

let currentLang = DEFAULT_LANG;
let currentFilter = 'all';
// Screenshots that failed once are not requested again on re-render (e.g. language switch).
const missingImages = new Set();

function store(key, value) {
  try { localStorage.setItem(key, value); } catch { /* storage unavailable */ }
}

function forget(key) {
  try { localStorage.removeItem(key); } catch { /* storage unavailable */ }
}

function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else node.setAttribute(k, v);
  }
  for (const child of children) node.append(child);
  return node;
}

// Tags and skills are plain tech names or {uz, en} pairs.
function label(l, lang) {
  return typeof l === 'string' ? l : l[lang];
}

// Stable hue per project so its placeholder colour never changes between visits.
function hueFor(id) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.codePointAt(0)) % 360;
  return h;
}

function initials(title) {
  const words = title.replace(/[^\p{L}\p{N}\s]/gu, '').split(/\s+/).filter(Boolean);
  if (/^\d+$/.test(words[0])) return words[0];
  if (words.length === 1) return words[0][0].toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

// Category pill text on each card (i18n keys).
const CAT_LABEL = { game: 'catGame', learn: 'catLearn', tools: 'catTools' };

const SVG_NS = 'http://www.w3.org/2000/svg';
function arrowIcon() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  for (const [k, v] of Object.entries({ class: 'icon icon-arrow', viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' })) svg.setAttribute(k, v);
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', 'M7 17L17 7M8 7h9v9');
  svg.append(path);
  return svg;
}

// The live-site button: the label and an up-right arrow. Its aria-label is the accessible name,
// so the arrow never changes what screen readers hear.
function openButton(href, label, ariaLabel) {
  return el('a', { class: 'btn btn-sm btn-primary btn-open', href, target: '_blank', rel: 'noopener', 'aria-label': ariaLabel }, [
    el('span', { text: label }),
    arrowIcon(),
  ]);
}

function linkButton(href, label, ariaLabel, variant) {
  return el('a', {
    class: `btn btn-sm ${variant}`,
    href,
    target: '_blank',
    rel: 'noopener',
    'aria-label': ariaLabel,
    text: label,
  });
}

function projectCard(p, t, lang) {
  const title = p.title[lang];
  const hue = hueFor(p.id);

  const placeholder = el('div', { class: 'card-placeholder', 'aria-hidden': 'true' }, [
    el('span', { text: initials(title) }),
  ]);
  const media = el('div', { class: 'card-media', style: `--h:${hue}` }, [placeholder]);

  if (p.img && !missingImages.has(p.img)) {
    const img = el('img', { alt: '', loading: 'lazy', decoding: 'async', width: '640', height: '400' });
    media.classList.add('is-loading'); // a soft shimmer until the screenshot arrives
    img.addEventListener('load', () => { media.classList.add('has-img'); media.classList.remove('is-loading'); });
    img.addEventListener('error', () => { missingImages.add(p.img); img.remove(); media.classList.remove('is-loading'); });
    img.src = p.img;
    // Already cached (e.g. on a language switch): show it at once, without the fade-in.
    if (img.complete && img.naturalWidth) { media.classList.add('has-img'); media.classList.remove('is-loading'); }
    media.append(img);
  }

  const actions = el('div', { class: 'card-actions' });
  if (p.live) {
    actions.append(openButton(p.live, t.open, `${t.open}: ${title} (${t.newTab})`));
  }
  actions.append(linkButton(p.repo, t.code, `${t.code}: ${title} (${t.newTab})`, 'btn-ghost'));

  const tags = el('ul', { class: 'tags' }, p.tags.map(tag => el('li', { text: label(tag, lang) })));
  // The title is the keyboard way into the details dialog; the screenshot is a bigger mouse target.
  const more = el('button', { type: 'button', class: 'card-more', 'data-project': p.id, 'aria-label': `${title}: ${t.details}` }, [
    el('span', { class: 'card-title-text', text: title }),
  ]);
  more.addEventListener('click', () => openProject(p.id, more));
  media.classList.add('is-clickable');
  media.addEventListener('click', () => openProject(p.id, more));

  return el('article', { class: 'card', 'data-cats': p.cats.join(' '), style: `view-transition-name: card-${p.id}` }, [
    media,
    el('div', { class: 'card-body' }, [
      // Decorative: the filters already say which category a project is in.
      el('div', { class: 'card-badges', 'aria-hidden': 'true' },
        p.cats.map(c => el('span', { class: 'card-badge', text: t[CAT_LABEL[c]] }))),
      el('h3', { class: 'card-title' }, [more]),
      el('p', { class: 'card-desc', text: p.desc[lang] }),
      tags,
      actions,
    ]),
  ]);
}

export function renderProjects(lang) {
  const grid = document.getElementById('project-grid');
  const t = i18n[lang];
  try {
    grid.replaceChildren(...projects.map(p => projectCard(p, t, lang)));
    applyFilter(currentFilter, false);
  } catch (err) {
    console.error(err);
    grid.replaceChildren(el('p', { class: 'fallback' }, [
      `${t.loadError} `,
      el('a', { href: 'https://github.com/oybek2009-chess?tab=repositories', text: 'github.com/oybek2009-chess' }),
    ]));
  }
}

export function renderSkills(lang) {
  const list = document.getElementById('skill-list');
  list.replaceChildren(...skills.map(s => el('li', { text: label(s, lang) })));
  // Running strip: a second, hidden copy follows the list so the loop has no gap.
  const marquee = list.closest('.marquee');
  if (!marquee) return;
  marquee.querySelector('.skills-copy')?.remove();
  const running = !reducedMotion.matches;
  marquee.classList.toggle('is-running', running);
  if (!running) return;
  const copy = list.cloneNode(true);
  copy.removeAttribute('id');
  copy.classList.add('skills-copy');
  copy.setAttribute('aria-hidden', 'true');
  list.after(copy);
  // About 45px a second, whatever the language makes the list's width.
  marquee.style.setProperty('--marquee-duration', `${Math.max(18, Math.round(list.scrollWidth / 45))}s`);
}

export function applyLang(lang) {
  if (!LANGS.includes(lang)) lang = DEFAULT_LANG;
  currentLang = lang;
  const t = i18n[lang];
  root.lang = lang;
  for (const node of document.querySelectorAll('[data-i18n]')) {
    const value = t[node.dataset.i18n];
    if (value !== undefined) node.textContent = value;
  }
  for (const node of document.querySelectorAll('[data-i18n-alt]')) {
    const value = t[node.dataset.i18nAlt];
    if (value !== undefined) node.alt = value;
  }
  for (const node of document.querySelectorAll('[data-i18n-placeholder]')) {
    const value = t[node.dataset.i18nPlaceholder];
    if (value !== undefined) node.placeholder = value;
  }
  for (const node of document.querySelectorAll('[data-i18n-label]')) {
    const value = t[node.dataset.i18nLabel];
    if (value !== undefined) node.setAttribute('aria-label', value);
  }
  for (const node of document.querySelectorAll('[data-i18n-aria]')) {
    const value = t[node.dataset.i18nAria];
    if (value !== undefined) {
      node.setAttribute('aria-label', value);
      node.title = value;
    }
  }
  // The button shows the language you would switch to, and is spoken in that language.
  const langBtn = document.getElementById('lang-toggle');
  const target = lang === 'uz' ? 'en' : 'uz';
  langBtn.textContent = target.toUpperCase();
  langBtn.lang = target;
  updateThemeLabel();
  updateMenuLabel();
  renderProjects(lang);
  renderSkills(lang);
  if (dialog?.open) fillDialog(dialogId);
  root.classList.remove('i18n-pending');
}

// The theme button says what pressing it will do.
function updateThemeLabel() {
  const t = i18n[currentLang];
  const value = root.dataset.theme === 'dark' ? t.themeToLight : t.themeToDark;
  const btn = document.getElementById('theme-toggle');
  btn.setAttribute('aria-label', value);
  btn.title = value;
}

// ---------- Phone menu ----------
// A full-screen overlay that grows as a circle out of the menu button (styles.css).
// Opening: un-hide, then add .is-open on the next frame so the clip-path transition runs.
// Closing: remove .is-open, and set `hidden` only once the circle has shrunk.
const menuBtn = document.getElementById('menu-toggle');
const menu = document.getElementById('mobile-menu');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const CLOSE_FALLBACK_MS = 700; // a bit longer than the 450ms transition
let finishClose = null; // pending end-of-close step, if a close is animating
// Everything the overlay covers; inert while it is open so screen readers cannot wander behind it.
const behindMenu = () => document.querySelectorAll('main, .site-footer, .skip-link');

function isMenuOpen() {
  return menuBtn.getAttribute('aria-expanded') === 'true';
}

function updateMenuLabel() {
  const t = i18n[currentLang];
  const value = isMenuOpen() ? t.menuClose : t.menuOpen;
  menuBtn.setAttribute('aria-label', value);
  menuBtn.title = value;
}

// The circle grows from the centre of the menu button.
function setMenuOrigin() {
  const r = menuBtn.getBoundingClientRect();
  menu.style.setProperty('--mx', `${r.left + r.width / 2}px`);
  menu.style.setProperty('--my', `${r.top + r.height / 2}px`);
}

function hideMenuNow() {
  finishClose = null;
  menu.hidden = true;
  root.classList.remove('menu-visible');
}

// instant: skip the closing animation (reduced motion, or the layout just changed).
export function setMenuOpen(open, { instant = false } = {}) {
  if (open === isMenuOpen()) return;
  menuBtn.setAttribute('aria-expanded', String(open));
  updateMenuLabel();
  root.classList.toggle('menu-open', open); // locks page scroll
  // Every close path (button, Escape, link, outside tap, resize, reduced motion) passes here.
  for (const node of behindMenu()) node.inert = open;

  if (open) {
    finishClose = null; // reopened mid-close: keep it visible
    setMenuOrigin();
    root.classList.add('menu-visible');
    menu.hidden = false;
    menu.getBoundingClientRect(); // commit the closed circle before transitioning from it
    menu.classList.add('is-open');
    return;
  }

  menu.classList.remove('is-open');
  if (instant || reducedMotion.matches) { hideMenuNow(); return; }
  const done = () => { if (finishClose === done) hideMenuNow(); };
  finishClose = done;
  setTimeout(done, CLOSE_FALLBACK_MS);
}

function initMenu() {
  menuBtn.addEventListener('click', () => setMenuOpen(!isMenuOpen()));

  menu.addEventListener('transitionend', e => {
    if (e.target === menu && e.propertyName === 'clip-path' && finishClose) finishClose();
  });

  // Any link in the menu navigates somewhere, so the menu is done.
  menu.addEventListener('click', e => {
    const link = e.target.closest('a');
    if (!link) return;
    setMenuOpen(false);
    // In-page link: the focused link is about to disappear, so put focus on the section heading.
    // Wait a frame: the browser's own jump to the anchor runs after this handler and resets focus.
    // preventScroll keeps that jump as the only scroll.
    const hash = link.getAttribute('href');
    if (hash.startsWith('#')) {
      const section = document.getElementById(hash.slice(1));
      const heading = section && (section.querySelector('h2[tabindex]') || section);
      if (heading) requestAnimationFrame(() => heading.focus({ preventScroll: true }));
    }
  });

  document.addEventListener('keydown', e => {
    if (!isMenuOpen()) return;
    if (e.key === 'Escape') {
      setMenuOpen(false);
      menuBtn.focus();
    } else if (e.key === 'Tab') {
      // Keep keyboard focus within the button and the overlay while it covers the page.
      const items = [menuBtn, ...menu.querySelectorAll('a[href]')];
      const first = items[0];
      const last = items[items.length - 1];
      const i = items.indexOf(document.activeElement);
      if (e.shiftKey && (i <= 0)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (i === -1 || i === items.length - 1)) { e.preventDefault(); first.focus(); }
    }
  });

  // A tap or click outside the links closes it (focus stays where the visitor put it).
  document.addEventListener('click', e => {
    if (isMenuOpen() && !e.target.closest('#mobile-menu a, #menu-toggle')) setMenuOpen(false);
  });

  // The menu only exists in the phone layout; rotating or resizing past it closes it.
  phoneQuery.addEventListener('change', e => {
    if (!e.matches && isMenuOpen()) setMenuOpen(false, { instant: true });
  });
  // Rotation within the phone layout moves the button; keep the circle centred on it.
  window.addEventListener('resize', () => { if (!menu.hidden) setMenuOrigin(); });
}

// ---------- Lively effects ----------
// All of these only read layout inside requestAnimationFrame and only write CSS variables or
// classes, so they never force extra layouts; listeners are passive.

// Header turns glassier once the page has scrolled.
function initHeaderScroll() {
  const header = document.querySelector('.site-header');
  let queued = false;
  const update = () => {
    queued = false;
    header.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  const onScroll = () => {
    if (!queued) { queued = true; requestAnimationFrame(update); }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  update();
}

// Cards tilt toward a mouse cursor (max 6deg) and a spotlight follows it.
// Only for real hover-capable fine pointers; the tilt is skipped with reduced motion.
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const TILT_MAX_DEG = 6;

function initCardTilt() {
  if (!finePointer.matches) return;
  const grid = document.getElementById('project-grid');
  let card = null;
  let rect = null; // cached while the pointer stays on one card (tilting changes its box)
  let x = 0;
  let y = 0;
  let queued = false;

  const reset = c => {
    c.classList.remove('is-tilting');
    c.style.removeProperty('--rx');
    c.style.removeProperty('--ry');
  };
  const frame = () => {
    queued = false;
    if (!card || !card.isConnected) return;
    rect ||= card.getBoundingClientRect();
    const px = Math.min(Math.max((x - rect.left) / rect.width, 0), 1);
    const py = Math.min(Math.max((y - rect.top) / rect.height, 0), 1);
    card.style.setProperty('--sx', `${(px * 100).toFixed(1)}%`);
    card.style.setProperty('--sy', `${(py * 100).toFixed(1)}%`);
    if (reducedMotion.matches) return;
    card.classList.add('is-tilting');
    card.style.setProperty('--ry', `${((px - 0.5) * 2 * TILT_MAX_DEG).toFixed(2)}deg`);
    card.style.setProperty('--rx', `${((0.5 - py) * 2 * TILT_MAX_DEG).toFixed(2)}deg`);
  };
  const onMove = e => {
    if (e.pointerType !== 'mouse') return;
    const next = e.target.closest('.card');
    if (next !== card) {
      if (card) reset(card);
      card = next;
      rect = null;
    }
    x = e.clientX;
    y = e.clientY;
    if (card && !queued) { queued = true; requestAnimationFrame(frame); }
  };
  const onLeave = () => {
    if (card) reset(card);
    card = null;
  };
  grid.addEventListener('pointermove', onMove, { passive: true });
  grid.addEventListener('pointerleave', onLeave, { passive: true });
  const forgetRect = () => { rect = null; };
  window.addEventListener('scroll', forgetRect, { passive: true });
}

// Desktop hero collage: the frames drift with the mouse at different depths (CSS turns
// --px/--py in -1..1 into a translate per layer). Fine pointers only, never with reduced motion,
// and only while the collage is shown (it is display: none below 900px).
const collageQuery = window.matchMedia('(min-width: 900px)');

function initCollageParallax() {
  const hero = document.querySelector('.hero');
  const collage = document.querySelector('.hero-collage');
  if (!hero || !collage) return;
  let rect = null;
  let x = 0;
  let y = 0;
  let queued = false;
  let inside = false; // a frame queued just before pointerleave must not undo the reset
  const active = () => finePointer.matches && collageQuery.matches && !reducedMotion.matches;

  const frame = () => {
    queued = false;
    if (!inside) return;
    rect ||= hero.getBoundingClientRect();
    const px = ((x - rect.left) / rect.width) * 2 - 1;
    const py = ((y - rect.top) / rect.height) * 2 - 1;
    collage.style.setProperty('--px', Math.min(Math.max(px, -1), 1).toFixed(3));
    collage.style.setProperty('--py', Math.min(Math.max(py, -1), 1).toFixed(3));
  };
  const onMove = e => {
    if (e.pointerType !== 'mouse' || !active()) return;
    inside = true;
    x = e.clientX;
    y = e.clientY;
    if (!queued) { queued = true; requestAnimationFrame(frame); }
  };
  const onLeave = () => {
    inside = false;
    collage.style.removeProperty('--px');
    collage.style.removeProperty('--py');
  };
  const forgetRect = () => { rect = null; };
  hero.addEventListener('pointermove', onMove, { passive: true });
  hero.addEventListener('pointerleave', onLeave, { passive: true });
  window.addEventListener('scroll', forgetRect, { passive: true });
  window.addEventListener('resize', forgetRect, { passive: true });
  reducedMotion.addEventListener('change', onLeave);
}

// Section heads, cards and the skills list fade and slide up as they come into view.
// The hidden start (.reveal) is only added here, so without JS or with reduced motion
// everything is simply visible.
function initReveal() {
  if (!('IntersectionObserver' in window) || reducedMotion.matches) return;
  const io = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-in');
      io.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -6% 0px' });
  let cardIndex = 0;
  for (const node of document.querySelectorAll('.section-head, .about-photo, .about-text, .card, .marquee, .cta')) {
    // Cards in the same row come in one after another.
    if (node.classList.contains('card')) node.style.setProperty('--reveal-delay', `${(cardIndex++ % 3) * 90}ms`);
    node.classList.add('reveal');
    io.observe(node);
  }
}

// ---------- Project filters ----------
// Cards stay in the page and are only hidden, so a language switch keeps the chosen filter.
function applyFilter(filter, announce) {
  currentFilter = filter;
  const grid = document.getElementById('project-grid');
  let shown = 0;
  for (const card of grid.querySelectorAll('.card')) {
    const show = filter === 'all' || card.dataset.cats.split(' ').includes(filter);
    card.hidden = !show;
    if (show) shown++;
  }
  grid.classList.toggle('is-filtered', filter !== 'all');
  // Wide cards only where they leave the 3-column rows full: a wide first card for 8 projects
  // (2 + 1, 3, 3); wide first and last cards for 10 (2 + 1, 3, 3, 1 + 2).
  grid.classList.toggle('has-featured', filter === 'all' && ((shown + 1) % 3 === 0 || (shown > 3 && (shown + 2) % 3 === 0)));
  grid.classList.toggle('has-featured-last', filter === 'all' && shown > 3 && (shown + 2) % 3 === 0);
  for (const b of document.querySelectorAll('.filter')) b.setAttribute('aria-pressed', String(b.dataset.filter === filter));
  if (announce) {
    const t = i18n[currentLang];
    document.getElementById('filter-status').textContent = t.filterCount.replace('{n}', String(shown));
  }
}

function initFilters() {
  const group = document.querySelector('.filters');
  if (!group) return;
  for (const b of group.querySelectorAll('.filter')) {
    const f = b.dataset.filter;
    const n = f === 'all' ? projects.length : projects.filter(p => p.cats.includes(f)).length;
    b.querySelector('.filter-count').textContent = String(n);
  }
  group.hidden = false;
  group.addEventListener('click', e => {
    const b = e.target.closest('.filter');
    if (!b || b.dataset.filter === currentFilter) return;
    const run = () => applyFilter(b.dataset.filter, true);
    // Cards glide to their new places where the browser supports view transitions.
    if (document.startViewTransition && !reducedMotion.matches) document.startViewTransition(run);
    else run();
  });
}

// ---------- Stats row ----------
// Project and skill counts come from data.js, so the row stays true as the lists grow.
// Numbers count up from 0 the first time the row comes into view.
function initStats() {
  const counts = { projects: projects.length, skills: skills.length };
  const nodes = [...document.querySelectorAll('[data-count]')];
  for (const node of nodes) {
    if (counts[node.dataset.count] !== undefined) node.textContent = String(counts[node.dataset.count]);
  }
  const row = document.querySelector('.stats');
  if (!row || !('IntersectionObserver' in window) || reducedMotion.matches) return;
  const run = () => {
    const start = performance.now();
    const duration = 1400;
    const targets = nodes.map(node => +node.textContent);
    const step = now => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      nodes.forEach((node, i) => { node.textContent = String(Math.round(targets[i] * eased)); });
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver(entries => {
    if (!entries.some(e => e.isIntersecting)) return;
    io.disconnect();
    run();
  }, { threshold: 0.4 });
  io.observe(row);
}

// ---------- Pointer glow + magnetic buttons (desktop) ----------
// One rAF loop while the mouse moves: the glow eases after the pointer, and a hovered
// magnetic button leans toward it (the translate property, so :active/hover transforms and the
// card tilt are untouched). Fine pointers only, never with reduced motion.
const MAGNET_SELECTOR = '.btn-primary, .btn-cta, .hero .btn-ghost, .filter';
const MAGNET_MAX_PX = 6;
const GLOW_EASE = 0.12;
// Glass buttons whose shine follows the mouse (--lx/--ly: the highlight's place in the button).
const SHINE_SELECTOR = '.btn-ghost, .icon-btn, .filter, .to-top, .btn-primary, .btn-cta';

function initPointerEffects() {
  if (!finePointer.matches || reducedMotion.matches) return;
  const glow = document.querySelector('.pointer-glow');
  let x = 0;
  let y = 0;
  let gx = 0;
  let gy = 0;
  let glowPlaced = false;
  let magnet = null;
  let looping = false;
  let shiny = null;
  const unshine = () => {
    if (shiny) { shiny.style.removeProperty('--lx'); shiny.style.removeProperty('--ly'); }
    shiny = null;
  };

  const release = () => {
    if (magnet) magnet.style.translate = '';
    magnet = null;
  };
  const tick = () => {
    // Read layout first, then write: no forced extra layouts.
    let pull = null;
    if (magnet && magnet.isConnected) {
      const r = magnet.getBoundingClientRect();
      const [tx, ty] = (magnet.style.translate || '0px 0px').split(' ').map(parseFloat);
      const cx = r.left - (tx || 0) + r.width / 2; // centre without the current pull
      const cy = r.top - (ty || 0) + r.height / 2;
      const nx = Math.max(-1, Math.min(1, (x - cx) / (r.width / 2)));
      const ny = Math.max(-1, Math.min(1, (y - cy) / (r.height / 2)));
      pull = `${(nx * MAGNET_MAX_PX).toFixed(2)}px ${(ny * MAGNET_MAX_PX).toFixed(2)}px`;
    }
    if (!glowPlaced) { gx = x; gy = y; glowPlaced = true; }
    gx += (x - gx) * GLOW_EASE;
    gy += (y - gy) * GLOW_EASE;
    if (glow) glow.style.transform = `translate3d(${gx.toFixed(1)}px, ${gy.toFixed(1)}px, 0)`;
    if (pull) magnet.style.translate = pull;
    looping = Math.abs(x - gx) > 0.5 || Math.abs(y - gy) > 0.5;
    if (looping) requestAnimationFrame(tick);
  };
  const onMove = e => {
    if (e.pointerType !== 'mouse') return;
    x = e.clientX;
    y = e.clientY;
    glow?.classList.add('is-on');
    const next = e.target.closest?.(MAGNET_SELECTOR) || null;
    if (next !== magnet) { release(); magnet = next; }
    const glassEl = e.target.closest?.(SHINE_SELECTOR) || null;
    if (glassEl !== shiny) { unshine(); shiny = glassEl; }
    if (shiny) {
      const r = shiny.getBoundingClientRect();
      // The highlight sits above the pointer, a little outside the top edge, like a light source.
      shiny.style.setProperty('--lx', `${(((x - r.left) / r.width) * 100).toFixed(1)}%`);
      shiny.style.setProperty('--ly', `${((((y - r.top) / r.height) * 100) - 60).toFixed(1)}%`);
    }
    if (!looping) { looping = true; requestAnimationFrame(tick); }
  };
  // Leaving the window: the glow fades out and any pulled button springs back.
  const onOut = e => {
    if (e.relatedTarget) return;
    glow?.classList.remove('is-on');
    release();
    unshine();
  };
  document.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('pointerout', onOut, { passive: true });
  window.addEventListener('blur', () => { glow?.classList.remove('is-on'); release(); });
}


// ---------- Liquid Glass loupe (desktop) ----------
// Over a screenshot or photo, a round glass lens follows the mouse and shows the spot under it
// LOUPE_ZOOM times larger, from the full-size image. It glides after the pointer (eased in a
// rAF loop), springs in and out, and bends at its rim where Chromium renders the lens filter.
const LOUPE_SELECTOR = '.card-media img, .pd-media img, .collage-frame img, .about-photo img';
const LOUPE_ZOOM = 2.5;
const LOUPE_SIZE = 180; // default diameter; the visitor can resize it (remembered)
const LOUPE_MIN = 120;
const LOUPE_MAX = 320;
const LOUPE_HINT_MS = 3200;
const LOUPE_HINTS_PER_VISIT = 3;
const LOUPE_EASE = 0.2;

// Where (x, y) on screen falls in the image as drawn: undoes a rotated collage frame and
// object-fit/object-position, so the lens shows exactly the pixels under the pointer.
function imagePoint(img, x, y) {
  const r = img.getBoundingClientRect();
  const frame = img.closest('.collage-frame');
  const deg = frame ? parseFloat(getComputedStyle(frame).rotate) || 0 : 0;
  const a = (-deg * Math.PI) / 180;
  const w = img.offsetWidth;
  const h = img.offsetHeight;
  const dx = x - (r.left + r.width / 2);
  const dy = y - (r.top + r.height / 2);
  const lx = dx * Math.cos(a) - dy * Math.sin(a) + w / 2;
  const ly = dx * Math.sin(a) + dy * Math.cos(a) + h / 2;
  const fit = getComputedStyle(img).objectFit;
  const [px, py] = getComputedStyle(img).objectPosition.split(' ').map(v => (v.endsWith('%') ? parseFloat(v) / 100 : 0.5));
  const nw = img.naturalWidth;
  const nh = img.naturalHeight;
  let sx = w / nw;
  let sy = h / nh;
  if (fit === 'cover') sx = sy = Math.max(sx, sy);
  else if (fit === 'contain') sx = sy = Math.min(sx, sy);
  const rw = nw * sx;
  const rh = nh * sy;
  return { ix: lx - (w - rw) * px, iy: ly - (h - rh) * py, rw, rh, deg };
}

function initLoupe() {
  if (!finePointer.matches) return;
  const view = el('div', { class: 'loupe-view' });
  const loupe = el('div', { class: 'loupe', 'aria-hidden': 'true' }, [view]);
  const hint = el('div', { class: 'loupe-hint', 'aria-hidden': 'true' });
  document.body.append(loupe, hint);
  const clampSize = v => Math.min(LOUPE_MAX, Math.max(LOUPE_MIN, Math.round(v)));
  let size = clampSize(Number(read('loupeSize')) || LOUPE_SIZE);
  let ds = size; // the drawn size eases toward size
  let hintsLeft = read('loupeSized') ? 0 : LOUPE_HINTS_PER_VISIT;
  let hintTimer = 0;
  let img = null;
  let x = 0;
  let y = 0;
  let lx = 0;
  let ly = 0;
  let placed = false;
  let looping = false;

  const hide = () => {
    img = null;
    placed = false;
    loupe.classList.remove('is-on');
    hint.classList.remove('is-on');
    root.classList.remove('is-loupe');
  };
  const frame = () => {
    if (!img || !img.isConnected) { looping = false; return; }
    const ease = reducedMotion.matches ? 1 : LOUPE_EASE;
    if (!placed) { lx = x; ly = y; placed = true; }
    lx += (x - lx) * ease;
    ly += (y - ly) * ease;
    ds += (size - ds) * (reducedMotion.matches ? 1 : 0.22);
    const p = imagePoint(img, lx, ly);
    loupe.style.setProperty('--loupe-size', `${ds.toFixed(1)}px`);
    loupe.style.translate = `${(lx - ds / 2).toFixed(1)}px ${(ly - ds / 2).toFixed(1)}px`;
    hint.style.translate = `${lx.toFixed(1)}px ${(ly + ds / 2 + 14).toFixed(1)}px`;
    view.style.backgroundSize = `${(p.rw * LOUPE_ZOOM).toFixed(1)}px ${(p.rh * LOUPE_ZOOM).toFixed(1)}px`;
    view.style.backgroundPosition = `${(ds / 2 - p.ix * LOUPE_ZOOM).toFixed(1)}px ${(ds / 2 - p.iy * LOUPE_ZOOM).toFixed(1)}px`;
    view.style.rotate = `${p.deg}deg`;
    looping = Math.abs(x - lx) > 0.2 || Math.abs(y - ly) > 0.2 || Math.abs(size - ds) > 0.3;
    if (looping) requestAnimationFrame(frame);
  };
  const onMove = e => {
    if (e.pointerType !== 'mouse') return;
    x = e.clientX;
    y = e.clientY;
    let next = e.target instanceof Element ? e.target.closest(LOUPE_SELECTOR) : null;
    // Only a loaded, visible image (the dialog's fades in once loaded).
    if (next && !(next.complete && next.naturalWidth && getComputedStyle(next).opacity !== '0')) next = null;
    if (next !== img) {
      if (!next) { hide(); return; }
      img = next;
      // Inside the modal dialog the lens must live in the dialog: the top layer covers <body>.
      if (loupe.parentElement !== (img.closest('dialog') || document.body)) (img.closest('dialog') || document.body).append(loupe, hint);
      view.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
      loupe.classList.add('is-on');
      root.classList.add('is-loupe');
      showHint();
    }
    if (!looping) { looping = true; requestAnimationFrame(frame); }
  };
  document.addEventListener('pointermove', onMove, { passive: true });
  const onOut = e => { if (!e.relatedTarget) hide(); };
  document.addEventListener('pointerout', onOut, { passive: true });
  // The page moves under a still pointer; the next mouse move brings the lens back.
  const onScroll = () => { if (img) hide(); };
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('close', hide, true);
  window.addEventListener('blur', hide);

  // How to resize, shown briefly the first few times the lens appears, until it has been used.
  function showHint() {
    if (hintsLeft <= 0) return;
    hintsLeft--;
    const t = i18n[currentLang];
    hint.textContent = t.loupeHint;
    hint.classList.add('is-on');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => hint.classList.remove('is-on'), LOUPE_HINT_MS);
  }
  const resize = next => {
    size = clampSize(next);
    store('loupeSize', String(size));
    if (!read('loupeSized')) store('loupeSized', '1');
    hintsLeft = 0;
    hint.classList.remove('is-on');
    if (!looping) { looping = true; requestAnimationFrame(frame); }
  };
  // Ctrl+wheel (a trackpad pinch arrives the same way) resizes the lens instead of zooming the
  // page, only while it is shown; a plain wheel still scrolls.
  const onWheel = e => {
    if (!img || !e.ctrlKey) return;
    e.preventDefault();
    resize(size * Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.002)));
  };
  document.addEventListener('wheel', onWheel, { passive: false });
  document.addEventListener('keydown', e => {
    if (!img || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '+' || e.key === '=') resize(size + 20);
    else if (e.key === '-' || e.key === '_') resize(size - 20);
  });
}

// ---------- Reading progress ----------
// Scroll-driven CSS animation where supported; otherwise this keeps --progress in step.
function initProgress() {
  const bar = document.querySelector('.progress');
  if (!bar || (window.CSS && CSS.supports('animation-timeline: scroll()'))) return;
  let queued = false;
  const update = () => {
    queued = false;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.setProperty('--progress', max > 0 ? Math.min(1, window.scrollY / max).toFixed(4) : '0');
  };
  const onScroll = () => {
    if (!queued) { queued = true; requestAnimationFrame(update); }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  update();
}

// ---------- Back to top ----------
// Appears once the hero has scrolled away. Lives in the footer, so the phone menu's inert
// (and its overlay) cover it.
function initToTop() {
  const btn = document.getElementById('to-top');
  const hero = document.querySelector('.hero');
  if (!btn || !hero) return;
  btn.hidden = false;
  const show = on => btn.classList.toggle('is-visible', on);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      show(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    }).observe(hero);
  } else {
    const onScroll = () => show(window.scrollY > hero.offsetHeight);
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  btn.addEventListener('click', () => {
    // Focus the skip target (top of the content) so keyboard and screen reader users land there too.
    document.getElementById('main').focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  });
}

// ---------- Load intro ----------
// The head script adds .intro (not with reduced motion), which keeps the hero parts hidden.
// Here the letters of "Oybek." are split into spans that rise one by one, then the chip,
// tagline, buttons, collage and stats fade up (CSS, .intro-run). Under a second in all; once.
function playIntro() {
  if (!root.classList.contains('intro')) return;
  const title = document.querySelector('.hero-title');
  if (!title) { root.classList.add('intro-run'); return; }
  const original = [...title.childNodes];

  // Where each glyph sits now (kerning included), and the gradient's box.
  const range = document.createRange();
  const chars = [];
  const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    for (let i = 0; i < node.length; i++) {
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      chars.push({ ch: node.data[i], left: range.getBoundingClientRect().left });
    }
  }
  const box = title.getBoundingClientRect();
  const sizeX = box.width * 2.2; // matches background-size: 220% 100% on .hero-title
  const sizeY = box.height;

  const letters = chars.map((c, i) => el('span', { class: 'intro-letter', 'aria-hidden': 'true', style: `--i:${i}`, text: c.ch }));
  // Screen readers keep reading the name as before ("Oybek"; the dot was aria-hidden).
  const name = el('span', { class: 'visually-hidden', text: title.textContent.replace(/\.$/, '') });
  title.classList.add('is-splitting');
  title.replaceChildren(name, ...letters);

  // Put each letter exactly where its glyph was and give it its slice of the gradient.
  const padLeft = parseFloat(getComputedStyle(letters[0]).paddingLeft) || 0;
  // Measure without the rise animation: its first frame is shifted down, which would shift the
  // gradient slices too. Turning it off and on again in the same frame does not skip the animation.
  letters.forEach(l => { l.style.animation = 'none'; });
  const rects = letters.map(l => l.getBoundingClientRect());
  letters.forEach(l => { l.style.animation = ''; });
  letters.forEach((l, i) => {
    const shift = chars[i].left - (rects[i].left + padLeft);
    l.style.left = `${shift.toFixed(2)}px`;
    l.style.backgroundSize = `${sizeX}px ${sizeY}px`;
    l.style.backgroundPosition = `${-(rects[i].left + shift - box.left)}px ${-(rects[i].top - box.top)}px`;
  });

  root.classList.add('intro-run');
  let restored = false;
  const restore = () => {
    if (restored) return;
    restored = true;
    title.replaceChildren(...original);
    title.classList.remove('is-splitting');
  };
  letters[letters.length - 1].addEventListener('animationend', restore, { once: true });
  setTimeout(restore, 2000);
}

// ---------- Colour palettes ----------
// Four palettes, each with light and dark tokens (styles.css). With no stored choice ("auto")
// each theme uses its default. The head script applies the same rule before first paint.
const PALETTES = ['binafsha', 'zumrad', 'shaftoli', 'okean'];
const PALETTE_DEFAULT = { light: 'binafsha', dark: 'binafsha' };
const paletteBtn = document.getElementById('palette-toggle');
const paletteMenu = document.getElementById('palette-menu');

function paletteChoice() {
  const stored = read('palette');
  return PALETTES.includes(stored) ? stored : 'auto';
}

function applyPalette() {
  const choice = paletteChoice();
  const theme = root.dataset.theme === 'dark' ? 'dark' : 'light';
  root.dataset.palette = choice === 'auto' ? PALETTE_DEFAULT[theme] : choice;
  for (const b of document.querySelectorAll('.palette-option')) {
    b.setAttribute('aria-pressed', String(b.dataset.paletteChoice === choice));
  }
  // Browser UI colour follows the page background of the palette.
  const bg = getComputedStyle(root).getPropertyValue('--bg').trim();
  if (bg) for (const m of document.querySelectorAll('meta[name="theme-color"]')) m.setAttribute('content', bg);
}

function setPaletteMenu(open, { focus = false } = {}) {
  if (!paletteBtn || open === !paletteMenu.hidden) return;
  paletteMenu.hidden = !open;
  paletteBtn.setAttribute('aria-expanded', String(open));
  if (open) (paletteMenu.querySelector('[aria-pressed="true"]') || paletteMenu.querySelector('button')).focus();
  else if (focus) paletteBtn.focus();
}

function initPalette() {
  if (!paletteBtn || !paletteMenu) return;
  paletteBtn.addEventListener('click', () => setPaletteMenu(paletteMenu.hidden));
  paletteMenu.addEventListener('click', e => {
    const b = e.target.closest('.palette-option');
    if (!b) return;
    if (b.dataset.paletteChoice === 'auto') forget('palette');
    else store('palette', b.dataset.paletteChoice);
    applyPalette(); // stays open, so palettes can be compared
  });
  paletteMenu.addEventListener('keydown', e => {
    const items = [...paletteMenu.querySelectorAll('.palette-option')];
    const i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      items[e.key === 'Home' ? 0 : items.length - 1].focus();
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !paletteMenu.hidden) setPaletteMenu(false, { focus: true });
  });
  // Clicking elsewhere or tabbing out closes it.
  document.addEventListener('click', e => {
    if (!paletteMenu.hidden && !e.target.closest('.palette')) setPaletteMenu(false);
  });
  paletteMenu.addEventListener('focusout', e => {
    if (e.relatedTarget && !e.relatedTarget.closest('.palette')) setPaletteMenu(false);
  });
}

// ---------- Project details dialog ----------
// A modal <dialog>: big screenshot, full text, category, tags and the two links, with
// previous/next through the projects the current filter shows. Its URL is #project/<id>
// (replaceState, so browsing projects does not fill the history).
const dialog = document.getElementById('project-dialog');
const DIALOG_CLOSE_FALLBACK_MS = 400;
let dialogId = null;
let dialogTrigger = null;

function dialogList() {
  const shown = projects.filter(p => currentFilter === 'all' || p.cats.includes(currentFilter)).map(p => p.id);
  return shown.includes(dialogId) ? shown : projects.map(p => p.id);
}

function fillDialog(id) {
  const p = projects.find(x => x.id === id);
  if (!p) return;
  const t = i18n[currentLang];
  const title = p.title[currentLang];
  const media = document.getElementById('pd-media');
  const img = document.getElementById('pd-img');
  media.style.setProperty('--h', hueFor(p.id));
  if (p.img && !missingImages.has(p.img)) {
    if (img.getAttribute('src') !== p.img) {
      media.classList.add('is-loading');
      img.classList.remove('is-loaded');
      img.onload = () => { img.classList.add('is-loaded'); media.classList.remove('is-loading'); };
      img.onerror = () => { media.classList.remove('is-loading'); };
      img.src = p.img;
      if (img.complete && img.naturalWidth) img.onload();
    }
    img.hidden = false;
  } else {
    img.hidden = true;
  }
  document.getElementById('pd-badges').replaceChildren(...p.cats.map(c => el('span', { class: 'pd-badge', text: t[CAT_LABEL[c]] })));
  document.getElementById('pd-title').textContent = title;
  document.getElementById('pd-about').textContent = p.about[currentLang];
  document.getElementById('pd-tags').replaceChildren(...p.tags.map(tag => el('li', { text: label(tag, currentLang) })));
  const actions = [];
  if (p.live) actions.push(openButton(p.live, t.open, `${t.open}: ${title} (${t.newTab})`));
  actions.push(linkButton(p.repo, t.code, `${t.code}: ${title} (${t.newTab})`, 'btn-ghost'));
  document.getElementById('pd-actions').replaceChildren(...actions);
  const list = dialogList();
  document.getElementById('pd-count').textContent = `${list.indexOf(id) + 1} / ${list.length}`;
}

function openProject(id, trigger = null) {
  if (!dialog || !projects.some(p => p.id === id)) return;
  dialogId = id;
  if (trigger) dialogTrigger = trigger;
  fillDialog(id);
  if (!dialog.open) {
    dialog.classList.remove('is-closing', 'is-landing');
    dialog.showModal();
    root.classList.add('dialog-open');
    const zoom = launchFrom(trigger?.closest('.card'), dialog.querySelector('.pd-card'));
    if (zoom) {
      // The zoom replaces the CSS pop-in for this opening.
      dialog.classList.add('is-launching');
      zoom.finished.catch(() => {}).finally(() => dialog.classList.remove('is-launching'));
    }
  }
  history.replaceState(null, '', projectHash(id));
}

function stepProject(delta) {
  const list = dialogList();
  const i = list.indexOf(dialogId);
  openProject(list[(i + delta + list.length) % list.length]);
}

function closeProject() {
  if (!dialog.open || dialog.classList.contains('is-closing')) return;
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    dialog.classList.remove('is-closing');
    dialog.close();
  };
  if (reducedMotion.matches) { finish(); return; }
  // Back into the shown project's card when it is on screen (the app-close of iOS).
  const card = document.querySelector(`.card-more[data-project="${dialogId}"]`)?.closest('.card');
  const panel = dialog.querySelector('.pd-card');
  const land = launchFrom(card, panel, true);
  if (land) {
    dialog.classList.add('is-landing');
    const end = () => { finish(); land.cancel(); dialog.classList.remove('is-landing'); };
    land.finished.catch(() => {}).finally(end);
    setTimeout(end, 900);
    return;
  }
  dialog.classList.add('is-closing');
  dialog.addEventListener('animationend', finish, { once: true });
  setTimeout(finish, DIALOG_CLOSE_FALLBACK_MS);
}

function initDialog() {
  if (!dialog) return;
  dialog.querySelector('.pd-close').addEventListener('click', closeProject);
  dialog.querySelector('.pd-prev').addEventListener('click', () => stepProject(-1));
  dialog.querySelector('.pd-next').addEventListener('click', () => stepProject(1));
  // Esc: animate out instead of the instant native close.
  dialog.addEventListener('cancel', e => { e.preventDefault(); closeProject(); });
  // A click on the backdrop lands on the <dialog> itself (the card fills its box).
  dialog.addEventListener('click', e => { if (e.target === dialog) closeProject(); });
  dialog.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    stepProject(e.key === 'ArrowRight' ? 1 : -1);
  });
  dialog.addEventListener('close', () => {
    root.classList.remove('dialog-open');
    history.replaceState(null, '', location.pathname + location.search);
    // Back to the card that opened it (re-rendered cards are found again by id).
    const back = dialogTrigger?.isConnected ? dialogTrigger : document.querySelector(`.card-more[data-project="${dialogId}"]`);
    back?.focus();
    dialogTrigger = null;
    dialogId = null;
  });
  const ids = projects.map(p => p.id);
  const fromHash = () => {
    const id = parseProjectHash(location.hash, ids);
    if (id) openProject(id);
  };
  window.addEventListener('hashchange', fromHash);
  fromHash();
}


// ---------- iOS motion ----------
// One spring for script-driven motion; CSS has the same curve as --spring. Browsers without
// linear() easing get a smooth ease-out instead.
const SPRING = typeof CSS !== 'undefined' && CSS.supports('transition-timing-function', 'linear(0, 1)')
  ? 'linear(0, 0.006, 0.025 2.8%, 0.101 6.1%, 0.539 18.9%, 0.721 25.3%, 0.849 31.5%, 0.937 38.1%, 0.968 41.8%, 0.991 45.7%, 1.006 50.1%, 1.015 55%, 1.017 63.9%, 1.001 85.9%, 1)'
  : 'cubic-bezier(0.2, 0.8, 0.2, 1)';

// App-launch zoom: the dialog panel grows out of (or, with reverse, shrinks back into) a card,
// like an app opening from its icon. Returns the Animation, or null when there is nothing to do.
function launchFrom(card, panel, reverse = false) {
  if (reducedMotion.matches || !card || !card.isConnected || card.hidden || !panel.animate) return null;
  const from = card.getBoundingClientRect();
  const to = panel.getBoundingClientRect();
  // Only from a card that is on screen; otherwise the plain fade is the honest motion.
  if (!from.width || !to.width || from.bottom < 0 || from.top > window.innerHeight) return null;
  const start = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`;
  const frames = [
    { transform: start, opacity: reverse ? 0 : 0.35 },
    { transform: 'none', opacity: 1 },
  ];
  return panel.animate(reverse ? frames.reverse() : frames, {
    duration: reverse ? 380 : 620,
    easing: reverse ? 'cubic-bezier(0.32, 0, 0.2, 1)' : SPRING,
    fill: reverse ? 'forwards' : 'none',
  });
}

// ---------- Spotlight search ----------
// Ctrl+K (Cmd+K) or / opens a glass search panel. Type to filter; arrows move, Enter opens the
// project's details. The input is a combobox over a listbox (aria-activedescendant).
const spot = document.getElementById('spotlight');
let spotIds = [];
let spotActive = -1;
let spotReturn = null;

function highlightTitle(title, query) {
  const node = el('span', { class: 'spotlight-title' });
  const q = query.trim().toLowerCase();
  const i = q ? title.toLowerCase().indexOf(q) : -1;
  if (i < 0) { node.textContent = title; return node; }
  node.append(title.slice(0, i), el('mark', { text: title.slice(i, i + q.length) }), title.slice(i + q.length));
  return node;
}

function setSpotActive(index, scroll = true) {
  const input = document.getElementById('spotlight-input');
  const items = spot.querySelectorAll('.spotlight-item');
  spotActive = index;
  items.forEach((item, i) => {
    item.setAttribute('aria-selected', String(i === index));
    item.classList.toggle('is-active', i === index);
  });
  if (index < 0) { input.removeAttribute('aria-activedescendant'); return; }
  input.setAttribute('aria-activedescendant', items[index].id);
  if (scroll) items[index].scrollIntoView({ block: 'nearest' });
}

function renderSpotlight() {
  const t = i18n[currentLang];
  const query = document.getElementById('spotlight-input').value;
  const results = searchProjects(query, projects, currentLang, c => t[CAT_LABEL[c]]);
  spotIds = results.map(r => r.project.id);
  document.getElementById('spotlight-list').replaceChildren(...results.map(({ project: p }, i) => {
    const title = p.title[currentLang];
    const thumb = p.img && !missingImages.has(p.img)
      ? el('img', { src: p.img, alt: '', loading: 'lazy', decoding: 'async', width: '96', height: '60' })
      : el('span', { class: 'spotlight-ph', style: `--h:${hueFor(p.id)}`, text: initials(title) });
    const item = el('li', { role: 'option', id: `spot-${p.id}`, class: 'spotlight-item', 'aria-selected': 'false', 'data-project': p.id }, [
      el('span', { class: 'spotlight-thumb', 'aria-hidden': 'true' }, [thumb]),
      el('span', { class: 'spotlight-text' }, [
        highlightTitle(title, query),
        el('span', { class: 'spotlight-desc', text: p.desc[currentLang] }),
      ]),
      el('span', { class: 'spotlight-cats', 'aria-hidden': 'true', text: p.cats.map(c => t[CAT_LABEL[c]]).join(' · ') }),
    ]);
    item.addEventListener('click', () => chooseSpot(p.id));
    const hover = () => { if (spotActive !== i) setSpotActive(i, false); };
    item.addEventListener('pointermove', hover, { passive: true });
    return item;
  }));
  document.getElementById('spotlight-empty').hidden = results.length > 0;
  setSpotActive(results.length ? 0 : -1, false);
  document.getElementById('spotlight-status').textContent = t.searchCount.replace('{n}', String(results.length));
}

function openSpotlight() {
  if (!spot || spot.open) return;
  if (isMenuOpen()) hideMenuNow();
  spotReturn = document.activeElement;
  const input = document.getElementById('spotlight-input');
  input.value = '';
  renderSpotlight();
  spot.classList.remove('is-closing');
  spot.showModal();
  root.classList.add('dialog-open');
  input.focus();
}

function closeSpotlight(restoreFocus = true) {
  if (!spot.open || spot.classList.contains('is-closing')) return;
  if (!restoreFocus) spotReturn = null;
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    spot.classList.remove('is-closing');
    spot.close();
  };
  if (reducedMotion.matches || !restoreFocus) { finish(); return; }
  spot.classList.add('is-closing');
  spot.addEventListener('animationend', finish, { once: true });
  setTimeout(finish, DIALOG_CLOSE_FALLBACK_MS);
}

function chooseSpot(id) {
  closeSpotlight(false);
  // Open from the project's card when it is on screen, so the zoom has a place to come from.
  openProject(id, document.querySelector(`.card-more[data-project="${id}"]`));
}

const isTyping = target => target instanceof Element && target.closest('input, textarea, select, [contenteditable="true"]');

function initSpotlight() {
  if (!spot) return;
  const input = document.getElementById('spotlight-input');
  document.getElementById('search-toggle').addEventListener('click', openSpotlight);
  spot.querySelector('.spotlight-cancel').addEventListener('click', () => closeSpotlight());
  input.addEventListener('input', renderSpotlight);
  input.addEventListener('keydown', e => {
    const n = spotIds.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (n) setSpotActive((spotActive + (e.key === 'ArrowDown' ? 1 : -1) + n) % n);
    } else if (e.key === 'Enter' && spotActive >= 0) {
      e.preventDefault();
      chooseSpot(spotIds[spotActive]);
    }
  });
  spot.addEventListener('cancel', e => { e.preventDefault(); closeSpotlight(); });
  spot.addEventListener('click', e => { if (e.target === spot) closeSpotlight(); });
  spot.addEventListener('close', () => {
    if (!dialog?.open) root.classList.remove('dialog-open');
    if (spotReturn?.isConnected) spotReturn.focus();
    spotReturn = null;
  });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (spot.open) closeSpotlight(); else if (!dialog?.open) openSpotlight();
    } else if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping(e.target) && !spot.open && !dialog?.open) {
      e.preventDefault();
      openSpotlight();
    }
  });
}

// ---------- Offline / installable ----------
function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  if (location.protocol !== 'https:' && !local) return;
  const register = () => {
    navigator.serviceWorker.register('sw.js').catch(err => {
      // Offline support is a bonus; the page works the same without it.
      console.warn('Service worker registration failed:', err);
    });
  };
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}

export function applyTheme(theme) {
  root.dataset.theme = theme === 'dark' ? 'dark' : 'light';
  updateThemeLabel();
  applyPalette();
}

function init() {
  const storedLang = read('lang');
  applyLang(LANGS.includes(storedLang) ? storedLang : DEFAULT_LANG);

  const storedTheme = read('theme');
  applyTheme(storedTheme === 'dark' || storedTheme === 'light'
    ? storedTheme
    : (darkQuery.matches ? 'dark' : 'light'));
  playIntro();

  // Follow the OS theme until the visitor picks one explicitly.
  darkQuery.addEventListener('change', e => {
    if (!read('theme')) applyTheme(e.matches ? 'dark' : 'light');
  });

  document.getElementById('theme-toggle').addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    store('theme', next);
  });

  const langBtn = document.getElementById('lang-toggle');
  langBtn.addEventListener('click', () => {
    const next = currentLang === 'uz' ? 'en' : 'uz';
    applyLang(next);
    store('lang', next);
    // A quick flip as the label changes; restarted on every press.
    if (reducedMotion.matches) return;
    langBtn.classList.remove('is-flipping');
    void langBtn.offsetWidth;
    langBtn.classList.add('is-flipping');
  });
  langBtn.addEventListener('animationend', () => langBtn.classList.remove('is-flipping'));

  initMenu();

  const year = String(new Date().getFullYear());
  for (const node of document.querySelectorAll('#year, .menu-year')) node.textContent = year;
  // Header buttons stay hidden until they work.
  initHeaderScroll();
  initCardTilt();
  initCollageParallax();
  initStats();
  initFilters();
  initReveal();
  initPointerEffects();
  initProgress();
  initToTop();
  initPalette();
  initDialog();
  initSpotlight();
  initLoupe();

  root.classList.add('ready');

  registerServiceWorker();
}

init();
