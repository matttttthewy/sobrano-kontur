'use strict';

const phoneShell = document.querySelector('.phone');
const phoneHome = phoneShell.querySelector('.phone-system-bar');
const phoneSwitcher = phoneShell.querySelector('.phone-switcher');
const phoneCards = phoneSwitcher.querySelector('.phone-recent-list');
const phoneApps = new Map([
  ['messenger', { name: 'Telegram', icon: '➤' }],
  ['instagram', { name: 'Instagram', icon: '◎' }],
  ['photos', { name: 'Фото', icon: '✿' }]
].map(([id, app]) => [id, {
  ...app, screen: document.getElementById(id),
  launcher: phoneShell.querySelector(`[aria-controls="${id}"]`)
}]));
let activePhoneApp = null;
let recentPhoneApps = [];
let homeGesture = null;
let cardGesture = null;
let ignoreCardClick = false;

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
  phoneSwitcher.hidden = true;
  phoneCards.replaceChildren();
  for (const [key, app] of phoneApps) {
    app.screen.hidden = key !== id;
    app.launcher.hidden = id !== null;
    app.launcher.setAttribute('aria-expanded', String(key === id));
  }
  if (id) {
    recentPhoneApps = [id, ...recentPhoneApps.filter(key => key !== id)];
    if (id !== previous) phoneApps.get(id).screen.dispatchEvent(new Event('phone-resume'));
  }
}

function openPhoneSwitcher() {
  if (!phoneSwitcher.hidden) return;
  if (!recentPhoneApps.length) return;
  showPhoneApp();
  for (const app of phoneApps.values()) app.launcher.hidden = true;
  phoneSwitcher.hidden = false;
  for (const id of recentPhoneApps) {
    const app = phoneApps.get(id);
    if (!app.snapshot) continue;
    const card = document.createElement('article');
    card.className = 'phone-recent-card';
    card.innerHTML = `<div class="phone-card-name"><span data-phone-icon="${id}" aria-hidden="true">${app.icon}</span>${app.name}</div>
      <div class="phone-card-frame" inert></div><button type="button" class="phone-card-open" data-phone-app="${id}" aria-label="Продолжить в ${app.name}"></button>`;
    const frame = card.querySelector('.phone-card-frame');
    const preview = app.snapshot.tree.cloneNode(true);
    const nodes = [...preview.querySelectorAll('*')];
    frame.append(preview);
    phoneCards.append(card);
    for (const [index, left, top] of app.snapshot.positions) nodes[index]?.scrollTo(left, top);
  }
  phoneCards.scrollLeft = 0;
  phoneCards.querySelector('button')?.focus({ preventScroll: true });
}

function leavePhoneApp() {
  const previous = activePhoneApp;
  showPhoneApp();
  (phoneApps.get(previous)?.launcher ?? phoneHome).focus({ preventScroll: true });
}

phoneHome.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  homeGesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
  phoneHome.setPointerCapture(event.pointerId);
});
phoneHome.addEventListener('pointermove', event => {
  if (event.pointerId !== homeGesture?.id) return;
  const travel = Math.max(0, homeGesture.y - event.clientY);
  phoneShell.style.setProperty('--phone-lift', String(Math.min(1, travel / 130)));
});
function finishHomeGesture(event) {
  if (event.pointerId !== homeGesture?.id) return;
  const up = homeGesture.y - event.clientY;
  const across = Math.abs(homeGesture.x - event.clientX);
  homeGesture = null;
  phoneShell.style.removeProperty('--phone-lift');
  if (event.type === 'pointerup' && up > 26 && up > across * 1.15) openPhoneSwitcher();
}
phoneHome.addEventListener('pointerup', finishHomeGesture);
phoneHome.addEventListener('pointercancel', finishHomeGesture);
phoneHome.addEventListener('dblclick', leavePhoneApp);
phoneHome.addEventListener('click', event => {
  if (event.detail === 0) leavePhoneApp();
});
phoneHome.addEventListener('keydown', event => {
  if (event.key !== 'ArrowUp') return;
  event.preventDefault();
  openPhoneSwitcher();
});

phoneCards.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'mouse' || event.button !== 0) return;
  ignoreCardClick = false;
  cardGesture = { id: event.pointerId, x: event.clientX, start: phoneCards.scrollLeft };
});
phoneCards.addEventListener('pointermove', event => {
  if (event.pointerId !== cardGesture?.id) return;
  const delta = event.clientX - cardGesture.x;
  if (Math.abs(delta) <= 5 && !ignoreCardClick) return;
  if (!ignoreCardClick) phoneCards.setPointerCapture(event.pointerId);
  ignoreCardClick = true;
  phoneCards.classList.add('phone-cards-dragging');
  phoneCards.scrollLeft = cardGesture.start - delta;
});
function finishCardGesture() {
  if (!cardGesture) return;
  cardGesture = null;
  phoneCards.classList.remove('phone-cards-dragging');
}
phoneCards.addEventListener('pointerup', finishCardGesture);
phoneCards.addEventListener('pointercancel', finishCardGesture);
phoneCards.addEventListener('pointerleave', () => {
  if (!ignoreCardClick) finishCardGesture();
});
phoneCards.addEventListener('click', event => {
  const button = event.target.closest('[data-phone-app]');
  if (!button || (ignoreCardClick && event.detail)) return;
  const id = button.dataset.phoneApp;
  showPhoneApp(id);
  phoneApps.get(id).screen.focus({ preventScroll: true });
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
  next.closest('article').scrollIntoView({ block: 'nearest', inline: 'center' });
}, true);
