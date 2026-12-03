'use strict';

const phoneShell = document.querySelector('.phone');
const phoneHome = phoneShell.querySelector('.phone-system-bar');
const phoneSwitcher = phoneShell.querySelector('.phone-switcher');
const phoneCards = phoneSwitcher.querySelector('.phone-recent-list');
const phoneReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const phoneApps = new Map([
  ['messenger', 'Telegram'],
  ['instagram', 'Instagram'],
  ['photos', 'Фото']
].map(([id, name]) => [id, {
  name, screen: document.getElementById(id),
  launcher: phoneShell.querySelector(`[aria-controls="${id}"]`)
}]));
let activePhoneApp = null;
let recentPhoneApps = [];
let homeGesture = null;
let ignoreHomeClick = false;
let cardGesture = null;
let ignoreCardClick = false;
let cardMotion = 0;

function animatePhoneSurface(surface, from) {
  if (!surface || !from || phoneReducedMotion.matches) return;
  const to = surface.getBoundingClientRect();
  if (!to.width || !to.height) return;
  surface.animate([
    {
      transformOrigin: 'top left',
      transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`
    },
    { transformOrigin: 'top left', transform: 'none' }
  ], { duration: 310, easing: 'cubic-bezier(.19,.76,.24,1)' });
}

function snapshotPhoneApp(app) {
  const tree = app.screen.cloneNode(true);
  tree.hidden = false;
  tree.removeAttribute('id');
  tree.classList.add('phone-card-screen');
  const originals = [...app.screen.querySelectorAll('*')];
  const copies = [...tree.querySelectorAll('*')];
  const positions = [];
  copies.forEach((element, index) => {
    const original = originals[index];
    if (original.scrollLeft || original.scrollTop) positions.push([index, original.scrollLeft, original.scrollTop]);
    element.removeAttribute('id');
    element.removeAttribute('autoplay');
    if (element.matches('audio, video, source')) element.removeAttribute('src');
    if (element.matches('input:not([type=file]), textarea')) element.value = original.value;
  });
  app.snapshot = { tree, positions };
}

function showPhoneApp(id = null) {
  if (activePhoneApp !== id && activePhoneApp) {
    const current = phoneApps.get(activePhoneApp);
    snapshotPhoneApp(current);
    current.screen.dispatchEvent(new Event('phone-suspend'));
  }
  const previous = activePhoneApp;
  activePhoneApp = id;
  stopCardMotion();
  cardGesture = null;
  ignoreCardClick = false;
  phoneCards.classList.remove('phone-cards-dragging');
  phoneSwitcher.hidden = true;
  phoneCards.replaceChildren();
  for (const [key, app] of phoneApps) {
    app.screen.hidden = key !== id;
    app.launcher.hidden = id !== null;
    app.launcher.setAttribute('aria-expanded', String(key === id));
  }
  if (id) {
    recentPhoneApps = [id, ...recentPhoneApps.filter(key => key !== id)];
    if (recentPhoneApps.length >= 2) phoneHome.title = 'Нажатие — рабочий стол. Смахивание вверх — недавние приложения.';
    if (id !== previous) phoneApps.get(id).screen.dispatchEvent(new Event('phone-resume'));
  }
}

function openPhoneSwitcher(from) {
  if (!phoneSwitcher.hidden || recentPhoneApps.length < 2) return;
  showPhoneApp();
  for (const app of phoneApps.values()) app.launcher.hidden = true;
  phoneSwitcher.hidden = false;
  for (const id of recentPhoneApps) {
    const app = phoneApps.get(id);
    if (!app.snapshot) continue;
    const card = document.createElement('article');
    card.className = 'phone-recent-card';
    card.innerHTML = `<div class="phone-card-name"><span class="phone-card-icon" data-phone-icon="${id}" aria-hidden="true"></span>${app.name}</div>
      <div class="phone-card-frame" inert></div><button type="button" class="phone-card-open" data-phone-app="${id}" aria-label="Продолжить в ${app.name}"></button>`;
    const frame = card.querySelector('.phone-card-frame');
    const preview = app.snapshot.tree.cloneNode(true);
    const nodes = [...preview.querySelectorAll('*')];
    frame.append(preview);
    phoneCards.append(card);
    for (const [index, left, top] of app.snapshot.positions) nodes[index]?.scrollTo(left, top);
  }
  phoneCards.scrollLeft = 0;
  animatePhoneSurface(phoneCards.querySelector('.phone-card-frame'), from);
  phoneCards.querySelector('button')?.focus({ preventScroll: true });
}

function leavePhoneApp() {
  const previous = activePhoneApp;
  showPhoneApp();
  (phoneApps.get(previous)?.launcher ?? phoneHome).focus({ preventScroll: true });
}

phoneHome.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  ignoreHomeClick = false;
  homeGesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
  phoneShell.classList.add('phone-lifting');
  phoneApps.get(activePhoneApp)?.screen.getAnimations().forEach(animation => animation.cancel());
  phoneHome.setPointerCapture(event.pointerId);
});
phoneHome.addEventListener('pointermove', event => {
  if (event.pointerId !== homeGesture?.id) return;
  if (phoneReducedMotion.matches || recentPhoneApps.length < 2) return;
  const travel = Math.max(0, homeGesture.y - event.clientY - 5);
  phoneShell.style.setProperty('--phone-lift', String(Math.min(1, travel / 155)));
});
function finishHomeGesture(event) {
  if (event.pointerId !== homeGesture?.id) return;
  const up = homeGesture.y - event.clientY;
  const across = Math.abs(homeGesture.x - event.clientX);
  const swipe = recentPhoneApps.length >= 2 && event.type === 'pointerup' && up > 26 && up > across * 1.15;
  const from = swipe ? phoneApps.get(activePhoneApp)?.screen.getBoundingClientRect() : null;
  ignoreHomeClick = event.type !== 'pointerup' || Math.hypot(up, across) > 8;
  homeGesture = null;
  phoneShell.classList.remove('phone-lifting');
  phoneShell.style.removeProperty('--phone-lift');
  if (swipe) openPhoneSwitcher(from);
}
phoneHome.addEventListener('pointerup', finishHomeGesture);
phoneHome.addEventListener('pointercancel', finishHomeGesture);
phoneHome.addEventListener('lostpointercapture', finishHomeGesture);
phoneHome.addEventListener('click', event => {
  if (!ignoreHomeClick || event.detail === 0) leavePhoneApp();
});
phoneHome.addEventListener('keydown', event => {
  if (event.key !== 'ArrowUp') return;
  event.preventDefault();
  openPhoneSwitcher();
});

function stopCardMotion() {
  cancelAnimationFrame(cardMotion);
  cardMotion = 0;
  phoneCards.classList.remove('phone-cards-settling');
}

function cardOffset(card) {
  const bounds = card.getBoundingClientRect();
  const origin = phoneCards.getBoundingClientRect();
  return phoneCards.scrollLeft + bounds.left + (bounds.width - origin.width) / 2 - origin.left;
}

function centerPhoneCard(card) {
  cancelAnimationFrame(cardMotion);
  const start = phoneCards.scrollLeft;
  const target = Math.max(0, Math.min(phoneCards.scrollWidth - phoneCards.clientWidth, cardOffset(card)));
  const distance = target - start;
  if (phoneReducedMotion.matches || Math.abs(distance) < 1) {
    phoneCards.scrollLeft = target;
    stopCardMotion();
    return;
  }
  phoneCards.classList.add('phone-cards-settling');
  const started = performance.now();
  const duration = Math.min(350, 205 + Math.abs(distance) * .45);
  function settle(time) {
    const progress = Math.max(0, Math.min(1, (time - started) / duration));
    phoneCards.scrollLeft = start + distance * (1 - (1 - progress) ** 3);
    if (progress < 1) cardMotion = requestAnimationFrame(settle);
    else stopCardMotion();
  }
  cardMotion = requestAnimationFrame(settle);
}

phoneCards.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  stopCardMotion();
  ignoreCardClick = false;
  if (event.pointerType !== 'mouse') return;
  cardGesture = {
    id: event.pointerId, x: event.clientX, start: phoneCards.scrollLeft,
    lastX: event.clientX, lastTime: event.timeStamp, velocity: 0
  };
});
phoneCards.addEventListener('pointermove', event => {
  if (event.pointerId !== cardGesture?.id) return;
  const delta = event.clientX - cardGesture.x;
  if (Math.abs(delta) <= 5 && !ignoreCardClick) return;
  if (!ignoreCardClick) phoneCards.setPointerCapture(event.pointerId);
  ignoreCardClick = true;
  phoneCards.classList.add('phone-cards-dragging');
  const elapsed = event.timeStamp - cardGesture.lastTime;
  if (elapsed > 0) cardGesture.velocity = .25 * cardGesture.velocity + .75 * (cardGesture.lastX - event.clientX) / elapsed;
  cardGesture.lastX = event.clientX;
  cardGesture.lastTime = event.timeStamp;
  phoneCards.scrollLeft = cardGesture.start - delta;
});
function finishCardGesture(event) {
  if (!cardGesture) return;
  const { lastTime, velocity } = cardGesture;
  cardGesture = null;
  if (ignoreCardClick) {
    const momentum = event.type === 'pointerup' && event.timeStamp - lastTime < 75 ? Math.max(-1.35, Math.min(1.35, velocity)) : 0;
    const projected = phoneCards.scrollLeft + momentum * 115;
    const cards = [...phoneCards.querySelectorAll('.phone-recent-card')];
    const nearest = cards.reduce((best, card) => Math.abs(cardOffset(card) - projected) < Math.abs(cardOffset(best) - projected) ? card : best, cards[0]);
    if (nearest) centerPhoneCard(nearest);
  }
  phoneCards.classList.remove('phone-cards-dragging');
}
phoneCards.addEventListener('pointerup', finishCardGesture);
phoneCards.addEventListener('pointercancel', finishCardGesture);
phoneCards.addEventListener('pointerleave', event => {
  if (!ignoreCardClick) finishCardGesture(event);
});
phoneCards.addEventListener('click', event => {
  const button = event.target.closest('[data-phone-app]');
  if (!button || (ignoreCardClick && event.detail)) return;
  const id = button.dataset.phoneApp;
  const from = button.closest('article').querySelector('.phone-card-frame').getBoundingClientRect();
  showPhoneApp(id);
  const screen = phoneApps.get(id).screen;
  screen.focus({ preventScroll: true });
  animatePhoneSurface(screen, from);
});
phoneSwitcher.querySelector('[data-phone-desktop]').addEventListener('click', leavePhoneApp);
document.addEventListener('keydown', event => {
  if (phoneSwitcher.hidden) return;
  if (event.key === 'Escape') {
    event.stopImmediatePropagation();
    leavePhoneApp();
  }
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  const cards = [...phoneCards.querySelectorAll('[data-phone-app]')];
  const next = cards[cards.indexOf(document.activeElement) + (event.key === 'ArrowRight' ? 1 : -1)];
  if (!next) return;
  event.preventDefault();
  next.focus({ preventScroll: true });
  centerPhoneCard(next.closest('article'));
}, true);
