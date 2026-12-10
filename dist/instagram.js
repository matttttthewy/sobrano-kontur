'use strict';

const instagram = document.querySelector('#instagram');
const instagramLauncher = document.querySelector('.instagram-launcher');
const reelMedia = [
  { id: 'night-out', author: 'lena.in.motion', caption: 'Когда наконец все собрались вместе ✨', avatar: 'lena', likes: 1127, comments: '16', shares: '42', saved: '31' },
  { id: 'no-gossip', author: 'misha.frames', caption: '«Меня это не касается» — и всё же…', avatar: 'misha', likes: 632, comments: '21', shares: '59', saved: '27' },
  { id: 'dinner-moment', author: 'dasha.daily', caption: 'Вечер, который хочется сохранить.', avatar: 'dasha', likes: 824, comments: '12', shares: '38', saved: '22' },
  { id: 'video-ideas', author: 'studio.motion', caption: 'Как рождаются идеи для коротких видео', avatar: 'oleg', likes: 2841, comments: '34', shares: '128', saved: '76' },
  { id: 'claude-youtube', author: 'ai.notes', caption: 'Claude смотрит YouTube. Ещё один способ работать с видео.', avatar: 'misha', likes: 3480, comments: '45', shares: '138', saved: '207' },
  { id: 'claude-code', author: 'studio.motion', caption: 'Что можно собрать с помощью Claude Code', avatar: 'oleg', likes: 1946, comments: '38', shares: '191', saved: '264' }
];
const igStoryPeople = [
  ['Моя история', 'misha'], ['studio.motion', 'oleg'], ['lena.in.motion', 'lena'],
  ['dasha.daily', 'dasha'], ['misha.frames', 'misha']
];
const igRecipients = [['Александр', 'oleg'], ['Даша', 'dasha'], ['Лена', 'lena'], ['Миша', 'misha'], ['Студия', 'oleg'], ['Заметки', 'lena']];
const igSections = { home: 'Главная', reels: 'Reels', inbox: 'Сообщения', search: 'Поиск', saved: 'Сохранённое', profile: 'Профиль', create: 'Создать', activity: 'Уведомления', friends: 'Друзья', story: 'Истории' };
const igPaths = {
  home: '<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2Z"/>',
  reels: '<rect x="3" y="3" width="18" height="18" rx="5"/><path class="ig-play-cut" fill="currentColor" stroke="none" d="m10 7.5 6 4.5-6 4.5Z"/>',
  inbox: '<path d="m21 3-5.8 18-3.7-8.5L3 8.8 21 3Zm-9.5 9.5L21 3"/>',
  heart: '<path d="M20.8 5a5 5 0 0 0-7.1 0L12 6.7 10.3 5a5 5 0 0 0-7.1 7.1L12 21l8.8-8.9a5 5 0 0 0 0-7.1Z"/>',
  comment: '<path d="M21 11.6a9 9 0 0 1-9 9c-1.6 0-3.2-.4-4.5-1.1L3 21l1.5-4.4A9 9 0 1 1 21 11.6Z"/>',
  bookmark: '<path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z"/>',
  repost: '<path d="m6 3-4 4 4 4M2 7h15a3 3 0 0 1 3 3v1m-2 10 4-4-4-4m4 4H7a3 3 0 0 1-3-3v-1"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  link: '<path d="m10 13 4-4m-6 6-1 1a3 3 0 1 1-4-4l4-4a3 3 0 0 1 4 0m5 1 1-1a3 3 0 1 1 4 4l-4 4a3 3 0 0 1-4 0"/>',
  share: '<path d="M9 10H5v11h14V10h-4M12 15V3m-4 4 4-4 4 4"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3Zm13 0a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3Zm13 0 5 6m0-6-5 6"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.7"/><path d="m16 16 5 5"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  play: '<path fill="currentColor" stroke="none" d="m8 4 13 8L8 20Z"/>',
  filter: '<path d="M3 6h18M6 12h12m-9 6h6"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="1.5"/><path d="m3 17 5-4 3 2 4-5 6 6"/>',
  collections: '<rect x="4" y="7" width="16" height="14" rx="2"/><path d="M6 4h12M8 1h8"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  chevronLeft: '<path d="m15 5-7 7 7 7"/>',
  chat: '<path d="M21 11a9 8 0 0 1-9 8H5l-3 2 1-6a9 8 0 1 1 18-4Z" fill="currentColor"/>',
  mail: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
  airdrop: '<path d="M5 18a10 10 0 1 1 14 0m-11-3a6 6 0 1 1 8 0m-6-3a2.5 2.5 0 1 1 4 0m-2 2 4 7H8Z"/>',
  copy: '<rect x="3" y="7" width="13" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/>',
  print: '<path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 13h12v8H6zM17 11h1"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14a4 4 0 0 0 8 0m-7-5h.02m6 0h.02"/>',
  compose: '<path d="M11 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-6m-2-10 3 3-9 9-4 1 1-4Z"/>',
  threads: '<path d="M19 8c-1-3-3-5-7-5-5 0-8 3-8 9s3 9 8 9c4 0 7-2 7-5 0-3-3-4-6-4s-4 1-4 3c0 3 6 3 6-1V9c0-3-3-4-5-2"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  grid: '<path d="M3 3h4v4H3zm7 0h4v4h-4zm7 0h4v4h-4zM3 10h4v4H3zm7 0h4v4h-4zm7 0h4v4h-4zM3 17h4v4H3zm7 0h4v4h-4zm7 0h4v4h-4z" fill="currentColor" stroke="none"/>',
  tagged: '<rect x="3" y="5" width="18" height="16" rx="3"/><circle cx="12" cy="10" r="2"/><path d="M7 19c0-5 10-5 10 0"/>',
  report: '<path d="M4 3h16v13h-5l-3 4-3-4H4zM12 6v4m0 3h.01"/>',
  view: '<path d="M2 14a11 11 0 0 1 20 0"/><circle cx="12" cy="14" r="3" fill="currentColor"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  instagramEdits: '<rect x="3" y="4" width="18" height="16" rx="4"/><path d="M12 4v16"/>'
};
const ig = { view: 'home', index: 0, feedY: 0, muted: false, likes: new Set(), saved: new Set(), follows: new Set(), sheet: null };
const igCountFormatter = new Intl.NumberFormat('ru-RU');
let reelView;
let igToastTimer;
let sheetReturnFocus;
let returnToChat = null;

function igIcon(name) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${igPaths[name]}</svg>`;
}

function igAvatar(name, extra = '') {
  return `<img class="ig-avatar ${extra}" src="avatars/${name}.webp" alt="">`;
}

function igButton(name, label, data = '') {
  return `<button type="button" class="ig-icon" aria-label="${label}" ${data}>${igIcon(name)}</button>`;
}

function reelIndex(id) {
  return reelMedia.findIndex(reel => reel.id === id);
}

function igLikeCount(reel) {
  return igCountFormatter.format(reel.likes + Number(ig.likes.has(reel.id)));
}

function reelLink(reel, time = 0) {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set('reel', reel.id);
  if (time > 0) url.searchParams.set('t', String(time));
  return url.href;
}

function reelForUrl(href) {
  try {
    const url = new URL(href);
    if (url.origin === location.origin && url.pathname === location.pathname) return reelMedia[reelIndex(url.searchParams.get('reel'))];
  } catch { /* Leave unrecognized links as text. */ }
  return null;
}

function reelStartTime(href) {
  const seconds = Number(new URL(href).searchParams.get('t'));
  return Number.isFinite(seconds) ? Math.min(420, Math.max(0, seconds)) : 0;
}

function igStatus() {
  return `<div class="ig-status" aria-hidden="true"><span>9:41</span><i class="ig-island"></i><span class="ig-signal"><i class="ig-cell"><i></i><i></i><i></i><i></i></i>${icon('wifi')} <b>94</b></span></div>`;
}

function igNav() {
  return `<nav class="ig-nav" aria-label="Разделы Instagram">${['home', 'reels', 'inbox', 'search', 'profile'].map(page =>
    `<button type="button" data-ig-page="${page}" aria-label="${igSections[page]}"${page === ig.view || page === 'search' && ig.view === 'saved' ? ' aria-current="page"' : ''}>
      ${page === 'profile' ? igAvatar('misha') : igIcon(page)}${page === 'inbox' ? '<i aria-hidden="true"></i>' : ''}</button>`).join('')}</nav>`;
}

function igStories() {
  return `<div class="ig-stories" aria-label="Истории">${igStoryPeople.map(([label, avatar], index) =>
    `<button type="button" data-ig-page="story"><span class="ig-story-ring${index === 0 ? ' self' : ''}">${igAvatar(avatar)}${index === 0 ? '<i>+</i>' : ''}</span><small>${index === 0 ? 'Ваша история' : label}</small></button>`).join('')}</div>`;
}

function igPost(reelId, hero = false) {
  const reel = reelMedia[reelIndex(reelId)];
  return `<article class="ig-post" data-ig-item="${reel.id}">
    <header>${igAvatar(reel.avatar)}<span><strong>${reel.author}${hero ? ' и ещё 2' : ''}</strong><small>♫ ${hero ? 'Оригинальное аудио' : 'Рекомендации для вас'}</small></span>${igButton('menu', 'Другие действия', 'data-ig-extra="options"')}</header>
    <button class="ig-feed-media${hero ? ' featured' : ''}" type="button" data-open-reel="${reel.id}" aria-label="Открыть Reels: ${reel.caption}">
      <img src="reels/${reel.id}.jpg" loading="${hero ? 'eager' : 'lazy'}" alt="">
      ${hero ? '<span class="ig-featured-copy">Один вечер<br>с друзьями</span>' : `<span class="ig-feed-play">${igIcon('play')}</span>`}</button>
    <div class="ig-post-actions">${igButton('heart', 'Нравится', 'data-ig-react="like" aria-pressed="false"')}<span data-ig-like-count aria-live="polite">${igLikeCount(reel)}</span>${igButton('comment', 'Комментарии', 'data-ig-extra="comments"')}
      ${igButton('repost', 'Репост', 'data-ig-react="repost" aria-pressed="false"')}${igButton('inbox', 'Поделиться', 'data-ig-share')}${igButton('bookmark', 'Сохранить', 'data-ig-react="save" aria-pressed="false"')}</div>
    <div class="ig-post-caption"><strong>${reel.author}</strong> ${reel.caption}<small>${hero ? '2 часа назад' : 'Вчера'}</small></div>
  </article>`;
}

function igFeed() {
  return `<header class="ig-top ig-feed-top">${igButton('plus', 'Создать', 'data-ig-page="create"')}
    <div class="ig-wordmark"><img src="reels/instagram-wordmark.svg" alt="Instagram"></div>
    <div class="ig-incoming">${igButton('heart', 'Уведомления', 'data-ig-page="activity"')}<i></i></div></header>
    <div class="ig-feed-scroll">${igStories()}${igPost('dinner-moment', true)}${igPost('claude-youtube')}${igPost('video-ideas')}</div>`;
}

function igReel(reel, index) {
  const rail = [
    ['heart', 'Нравится', 'data-ig-react="like" aria-pressed="false"', igLikeCount(reel)],
    ['comment', 'Комментарии', 'data-ig-extra="comments"', reel.comments],
    ['repost', 'Репост', 'data-ig-react="repost" aria-pressed="false"', ''],
    ['inbox', 'Поделиться', 'data-ig-share', reel.shares],
    ['bookmark', 'Сохранить', 'data-ig-react="save" aria-pressed="false"', reel.saved],
    ['menu', 'Другие действия', 'data-ig-extra="options"', '']
  ];
  return `<article class="ig-reel" data-ig-item="${reel.id}" aria-label="Ролик ${index + 1} из ${reelMedia.length}: ${reel.caption}">
    <video playsinline loop preload="metadata" poster="reels/${reel.id}.jpg" aria-label="${reel.caption}"></video>
    <div class="ig-reel-shade"></div>
    <button type="button" class="ig-reel-tap" data-ig-play aria-label="Приостановить ролик"><span>${igIcon('play')}</span></button>
    <div class="ig-reel-rail">${rail.map(([symbol, label, attr, count]) => {
      const likeCountAttrs = symbol === 'heart' ? ' data-ig-like-count aria-live="polite"' : '';
      return `<div>${igButton(symbol, label, attr)}${count ? `<small${likeCountAttrs}>${count}</small>` : ''}</div>`;
    }).join('')}</div>
    <div class="ig-reel-caption">
      <div class="ig-reel-author">${igAvatar(reel.avatar)}<div><strong>${reel.author}</strong><small>♫ Оригинальная аудиодорожка</small></div><button type="button" data-ig-follow aria-pressed="false">Подписаться</button></div>
      <p>${reel.caption}</p>
    </div>
    <input class="ig-reel-progress" type="range" min="0" max="0" step="any" value="0" aria-label="Перемотка ролика" disabled>
    <button class="ig-icon ig-reel-sound" type="button" data-ig-sound aria-label="${ig.muted ? 'Включить звук' : 'Выключить звук'}">${igIcon(ig.muted ? 'mute' : 'sound')}</button>
  </article>`;
}

function igReels() {
  return `<header class="ig-top ig-reels-top">${returnToChat ? `<button type="button" class="ig-icon" data-ig-back-chat aria-label="Вернуться в чат">${icon('back')}</button>` : igButton('plus', 'Создать', 'data-ig-page="create"')}
    <div class="ig-reels-tabs"><strong>Reels</strong><button type="button" data-ig-page="friends">Друзья ${igAvatar('lena')}${igAvatar('dasha')}</button></div></header>
    <div class="ig-reel-list" role="region" aria-label="Короткие видео" tabindex="0">${reelMedia.map(igReel).join('')}</div>`;
}

function igDemo() {
  const symbol = Object.hasOwn(igPaths, ig.view) ? ig.view : 'reels';
  return `<div class="ig-demo"><header><h2>${igSections[ig.view]}</h2></header><div>${igIcon(symbol)}<p>Демонстрационный вариант</p></div></div>`;
}

function paintIgControls() {
  instagram.querySelectorAll('[data-ig-item]').forEach(item => {
    const { igItem: id } = item.dataset;
    for (const [action, values] of [['like', ig.likes], ['save', ig.saved], ['repost', igScreenState.reposted]]) {
      const button = item.querySelector(`[data-ig-react="${action}"]`);
      button?.setAttribute('aria-pressed', String(values.has(id)));
    }
    const counter = item.querySelector('[data-ig-like-count]');
    if (counter) {
      const count = igLikeCount(reelMedia[reelIndex(id)]);
      if (counter.textContent !== count) counter.textContent = count;
    }
    const follow = item.querySelector('[data-ig-follow]');
    if (follow) {
      const followed = ig.follows.has(id);
      follow.textContent = followed ? 'Вы подписаны' : 'Подписаться';
      follow.setAttribute('aria-pressed', String(followed));
    }
  });
}

function renderInstagram() {
  reelView?.dispose();
  reelView = null;
  instagram.dataset.view = ig.view;
  const views = { home: igFeed, reels: igReels, search: igExplore, saved: igExplore, inbox: igInbox, profile: igProfile };
  instagram.innerHTML = `${igStatus()}${(views[ig.view] || igDemo)()}${igNav()}
    <span class="ig-toast" role="status" hidden></span>`;
  paintIgControls();
  if (ig.view === 'reels') reelView = setupIgReels();
  else if (ig.view === 'home') instagram.querySelector('.ig-feed-scroll').scrollTop = ig.feedY;
}

function showIgPage(view, index = ig.index) {
  const feed = instagram.querySelector('.ig-feed-scroll');
  if (feed) ig.feedY = feed.scrollTop;
  ig.view = view;
  ig.index = index;
  closeIgShare();
  renderInstagram();
  (instagram.querySelector('.ig-reel-list') || instagram.querySelector(`[data-ig-page="${view}"]`))?.focus({ preventScroll: true });
}

let reelCue = 0;

function openInstagram(view = 'home', index = 0, time = 0, fromChat = null) {
  reelCue = time;
  returnToChat = fromChat;
  showPhoneApp('instagram');
  showIgPage(view, index);
}

function closeInstagram() {
  leavePhoneApp();
  const url = new URL(location.href);
  if (url.searchParams.has('reel')) {
    url.searchParams.delete('reel');
    url.searchParams.delete('t');
    history.replaceState(history.state, '', url.href);
  }
}

function setupIgReels() {
  const list = instagram.querySelector('.ig-reel-list');
  const slides = Array.from(list.querySelectorAll('.ig-reel'));
  const events = new AbortController();
  const options = { signal: events.signal };
  let focused = -1;
  let scrollPause;
  let drag;
  let blockTap = false;
  let scrollingTo = null;
  let playAttempt = 0;
  const videoUrls = new Set();

  function paintSound(slide) {
    const button = slide.querySelector('[data-ig-sound]');
    const muted = slide.querySelector('video').muted;
    button.setAttribute('aria-label', muted ? 'Включить звук' : 'Выключить звук');
    button.innerHTML = igIcon(muted ? 'mute' : 'sound');
  }

  function playCurrent() {
    if (focused === -1 || instagram.hidden || ig.sheet || document.hidden) return;
    const slide = slides[focused];
    const video = slide.querySelector('video');
    const attempt = ++playAttempt;
    video.muted = ig.muted;
    paintSound(slide);
    video.play().catch(error => {
      if (error.name !== 'NotAllowedError' || attempt !== playAttempt || events.signal.aborted
        || instagram.hidden || slide !== slides[focused] || ig.muted || !video.paused) return;
      video.muted = true;
      paintSound(slide);
      video.play().catch(() => {});
    });
  }

  async function loadCue(video, index, seconds) {
    const source = `reels/${reelMedia[index].id}.mp4`;
    try {
      const response = await fetch(source, options);
      if (!response.ok) throw new Error('Video unavailable');
      const blob = await response.blob();
      if (events.signal.aborted || focused !== index) return;
      const url = URL.createObjectURL(blob);
      videoUrls.add(url);
      video.addEventListener('loadedmetadata', () => {
        if (focused !== index) return;
        video.currentTime = Math.min(seconds, Math.max(0, video.duration - .1));
        playCurrent();
      }, { ...options, once: true });
      video.src = url;
    } catch (error) {
      if (error.name === 'AbortError' || focused !== index) return;
      video.src = source;
      playCurrent();
      igToast('Не удалось перейти к фрагменту. Открыто начало ролика.');
    }
  }

  function select(index) {
    if (focused === index) return;
    playAttempt++;
    focused = index;
    ig.index = index;
    const cue = reelCue;
    reelCue = 0;
    slides.forEach((slide, position) => {
      const current = position === index;
      const video = slide.querySelector('video');
      slide.inert = !current;
      slide.setAttribute('aria-hidden', String(!current));
      if (current) {
        if (cue) void loadCue(video, index, cue);
        else if (!video.hasAttribute('src')) video.src = `reels/${reelMedia[index].id}.mp4`;
        video.muted = ig.muted;
        paintSound(slide);
      } else {
        video.pause();
        if (video.hasAttribute('src') && Math.abs(position - index) > 1) {
          video.removeAttribute('src');
          video.load();
        }
      }
    });
    if (!cue) playCurrent();
  }

  function jump(index, smooth = true) {
    const destination = Math.max(0, Math.min(slides.length - 1, index));
    clearTimeout(scrollPause);
    scrollingTo = destination;
    const behavior = smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto';
    list.scrollTo({ top: destination * list.clientHeight, behavior });
    if (behavior === 'auto') {
      scrollingTo = null;
      select(destination);
    }
  }

  function settle() {
    if (drag?.dragged || !list.clientHeight) return;
    const position = Math.round(list.scrollTop / list.clientHeight);
    scrollingTo = null;
    select(Math.min(position, slides.length - 1));
  }

  list.addEventListener('scroll', () => {
    if (drag?.dragged) return;
    clearTimeout(scrollPause);
    if (scrollingTo !== null && Math.abs(list.scrollTop - scrollingTo * list.clientHeight) < 3) settle();
    else scrollPause = setTimeout(settle, 110);
  }, { ...options, passive: true });

  list.addEventListener('scrollend', settle, options);

  list.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || !event.target.closest('.ig-reel-tap')) return;
    drag = { startY: event.clientY, position: list.scrollTop, index: ig.index, dragged: false };
  }, options);
  list.addEventListener('pointermove', event => {
    if (!drag) return;
    const shift = drag.startY - event.clientY;
    if (!drag.dragged && Math.abs(shift) > 10) {
      drag.dragged = true;
      list.classList.add('ig-dragging');
      list.setPointerCapture(event.pointerId);
    }
    if (drag.dragged) list.scrollTop = drag.position + shift;
  }, options);
  function endDrag(event) {
    if (!drag) return;
    const { startY, index, dragged } = drag;
    drag = null;
    list.classList.remove('ig-dragging');
    if (dragged) {
      blockTap = true;
      setTimeout(() => { blockTap = false; }, 250);
      const delta = startY - event.clientY;
      jump(index + (Math.abs(delta) > 45 ? Math.sign(delta) : 0));
    }
  }
  list.addEventListener('pointerup', endDrag, options);
  list.addEventListener('pointercancel', endDrag, options);
  list.addEventListener('click', event => {
    if (blockTap && event.target.closest('.ig-reel-tap')) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, { ...options, capture: true });
  list.addEventListener('keydown', event => {
    if (event.target.matches('.ig-reel-progress')) return;
    let shift = 0;
    if (['ArrowDown', 'PageDown'].includes(event.key)) shift = 1;
    if (['ArrowUp', 'PageUp'].includes(event.key)) shift = -1;
    if (shift) {
      event.preventDefault();
      jump((scrollingTo ?? ig.index) + shift);
    }
    if (event.code === 'Space' && event.target === list) {
      event.preventDefault();
      togglePlay();
    }
  }, options);

  slides.forEach(slide => {
    const video = slide.querySelector('video');
    const button = slide.querySelector('[data-ig-play]');
    const progress = slide.querySelector('.ig-reel-progress');
    function updatePlay() {
      button.setAttribute('aria-label', video.paused ? 'Воспроизвести ролик' : 'Приостановить ролик');
      button.classList.toggle('paused', video.paused);
    }
    for (const event of ['play', 'pause', 'error']) video.addEventListener(event, updatePlay, options);
    function paintProgress() {
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      progress.disabled = duration <= 0;
      progress.max = String(duration);
      progress.value = String(video.currentTime);
      progress.style.setProperty('--ig-played', `${duration ? video.currentTime / duration * 100 : 0}%`);
      progress.setAttribute('aria-valuetext', `${voiceTime(Math.floor(video.currentTime))} из ${voiceTime(Math.floor(duration))}`);
    }
    for (const event of ['loadedmetadata', 'durationchange', 'timeupdate', 'seeking', 'emptied']) {
      video.addEventListener(event, paintProgress, options);
    }
    function seek(seconds) {
      if (progress.disabled) return;
      video.currentTime = Math.max(0, Math.min(video.duration, seconds));
      paintProgress();
    }
    progress.addEventListener('input', () => seek(progress.valueAsNumber), options);
    progress.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
      event.preventDefault();
      const forward = event.key === 'ArrowRight' || event.key === 'ArrowUp';
      seek(video.currentTime + (forward ? 5 : -5));
    }, options);
    updatePlay();
  });

  function togglePlay() {
    const video = slides[focused].querySelector('video');
    if (video.paused) playCurrent();
    else video.pause();
  }

  function toggleSound() {
    const slide = slides[focused];
    const video = slide.querySelector('video');
    ig.muted = !video.muted;
    playAttempt++;
    video.muted = ig.muted;
    paintSound(slide);
    if (!ig.muted) playCurrent();
  }

  function pause() {
    playAttempt++;
    slides[focused]?.querySelector('video').pause();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  }, options);
  const resize = new ResizeObserver(() => { if (!instagram.hidden) jump(ig.index, false); });
  resize.observe(list);
  jump(ig.index, false);
  return {
    togglePlay, toggleSound, pause, playCurrent, jump,
    dispose() {
      resize.disconnect();
      clearTimeout(scrollPause);
      events.abort();
      slides.forEach(slide => {
        const video = slide.querySelector('video');
        video.pause();
        video.removeAttribute('src');
        video.load();
      });
      videoUrls.forEach(url => URL.revokeObjectURL(url));
    }
  };
}

function igToast(text) {
  const toast = instagram.querySelector('.ig-toast');
  if (!toast) return;
  clearTimeout(igToastTimer);
  toast.textContent = text;
  toast.hidden = false;
  igToastTimer = setTimeout(() => { toast.hidden = true; }, 2100);
}

function sharePeople(filter = '') {
  return igRecipients.filter(([name]) => name.toLocaleLowerCase('ru').includes(filter.trim().toLocaleLowerCase('ru'))).map(([name, avatar]) =>
    `<button type="button" data-ig-share-demo>${igAvatar(avatar)}<span>${name}</span></button>`).join('') || '<p>Никого не найдено</p>';
}

function openIgShare(reel, origin) {
  if (ig.sheet) closeIgShare();
  const player = instagram.querySelector('.ig-reel:not([inert]) video');
  const resume = player && !player.paused;
  reelView?.pause();
  sheetReturnFocus = origin;
  ig.sheet = { reel, resume };
  instagram.insertAdjacentHTML('beforeend', `<div class="ig-share-backdrop" data-ig-close></div>
    <section class="ig-share-sheet" role="dialog" aria-modal="true" aria-label="Поделиться роликом" tabindex="-1">
      <button type="button" class="ig-share-handle" data-ig-close aria-label="Закрыть панель «Поделиться»"><i></i></button>
      <label class="ig-share-search">${igIcon('search')}<input type="search" placeholder="Поиск" aria-label="Поиск контактов"></label>
      <div class="ig-share-people">${sharePeople()}</div>
      <div class="ig-share-feedback" role="status" hidden></div>
      <div class="ig-share-tray">
        <button type="button" data-ig-copy><span>${igIcon('link')}</span><small>Копировать<br>ссылку</small></button>
        <button type="button" data-ig-share-demo><span>${igIcon('plus')}</span><small>Добавить<br>в историю</small></button>
        <button type="button" data-ig-system-share><span>${igIcon('share')}</span><small>Поделиться</small></button>
        <a href="reels/${reel.id}.mp4" download><span>${icon('download')}</span><small>Скачать</small></a>
      </div>
    </section>`);
  instagram.querySelector('.ig-share-sheet').focus({ preventScroll: true });
}

function closeIgShare(restoreFocus = false) {
  const resume = ig.sheet?.resume;
  instagram.querySelectorAll('.ig-share-backdrop, .ig-share-sheet').forEach(element => element.remove());
  ig.sheet = null;
  if (restoreFocus) {
    sheetReturnFocus?.focus({ preventScroll: true });
    if (resume) reelView?.playCurrent();
  }
  sheetReturnFocus = null;
}

async function copyIgLink(button) {
  const sheet = ig.sheet;
  if (!sheet) return;
  const link = reelLink(sheet.reel);
  try {
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText(link);
  } catch {
    if (sheet !== ig.sheet) return;
    const feedback = instagram.querySelector('.ig-share-feedback');
    const field = document.createElement('input');
    field.type = 'url';
    field.readOnly = true;
    field.value = link;
    field.setAttribute('aria-label', 'Ссылка на ролик');
    feedback.hidden = false;
    feedback.replaceChildren(field);
    field.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch { /* The selected link can still be copied manually. */ }
    if (!copied) return;
    feedback.hidden = true;
  }
  if (sheet !== ig.sheet) return;
  button.innerHTML = `<span>${igIcon('check')}</span><small>Скопировано</small>`;
  const feedback = instagram.querySelector('.ig-share-feedback');
  feedback.hidden = false;
  feedback.textContent = 'Ссылка скопирована';
}

async function shareIgLink(button) {
  const reel = ig.sheet?.reel;
  if (!reel) return;
  if (navigator.share) {
    try {
      await navigator.share({ title: reel.caption, url: reelLink(reel) });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  if (ig.sheet?.reel === reel) await copyIgLink(button);
}

instagramLauncher.addEventListener('click', () => {
  if (!instagram.firstElementChild) openInstagram();
  else {
    showPhoneApp('instagram');
    (instagram.querySelector('.ig-share-handle') || instagram).focus({ preventScroll: true });
  }
});
let resumeInstagramVideo = false;
instagram.addEventListener('phone-suspend', () => {
  const video = instagram.querySelector('.ig-reel:not([inert]) video');
  resumeInstagramVideo = Boolean(video && !video.paused);
  reelView?.pause();
});
instagram.addEventListener('phone-resume', () => {
  if (resumeInstagramVideo) reelView?.playCurrent();
});
instagram.addEventListener('input', event => {
  if (event.target.closest('.ig-share-search')) instagram.querySelector('.ig-share-people').innerHTML = sharePeople(event.target.value);
  handleIgScreenInput(event);
});
instagram.addEventListener('submit', handleIgScreenSubmit);
instagram.addEventListener('click', event => {
  if (event.target.closest('[data-ig-close]')) return closeIgShare(true);
  const button = event.target.closest('button');
  if (!button) return;
  const data = button.dataset;
  if ('igBackChat' in data && returnToChat) {
    const thread = returnToChat;
    showPhoneApp('messenger');
    if (model.thread !== thread || !phoneMessenger.firstElementChild) {
      model.thread = thread;
      render();
    } else phoneMessenger.focus({ preventScroll:true });
    return;
  }
  if ('igCopy' in data) return void copyIgLink(button);
  if ('igSystemShare' in data) return void shareIgLink(button);
  if ('igShareDemo' in data) {
    const feedback = instagram.querySelector('.ig-share-feedback');
    feedback.hidden = false;
    feedback.textContent = 'Демонстрационный вариант';
    return;
  }
  if (handleIgScreenClick(button)) return;
  if (data.openReel) return showIgPage('reels', reelIndex(data.openReel));
  if (data.igPage) {
    if (data.igPage !== ig.view) showIgPage(data.igPage);
    return;
  }
  if ('igPlay' in data) return reelView?.togglePlay();
  if ('igSound' in data) return reelView?.toggleSound();
  const id = button.closest('[data-ig-item]')?.dataset.igItem;
  if (!id) return;
  if ('igShare' in data) return openIgShare(reelMedia[reelIndex(id)], button);
  const changes = 'igFollow' in data ? ig.follows : data.igReact === 'like' ? ig.likes : data.igReact === 'save' ? ig.saved
    : data.igReact === 'repost' ? igScreenState.reposted : null;
  if (!changes) return;
  if (changes.has(id)) changes.delete(id);
  else changes.add(id);
  paintIgControls();
  if (data.igReact === 'save') igToast(changes.has(id) ? 'Сохранено' : 'Удалено из сохранённого');
});
document.addEventListener('keydown', event => {
  if (instagram.hidden) return;
  if (event.key === 'Escape') {
    if (ig.sheet) closeIgShare(true);
    else if (ig.view === 'inbox' && igScreenState.person !== null) { igScreenState.person = null; renderInstagram(); }
    else if (ig.view !== 'home') showIgPage('home');
    else closeInstagram();
  }
  if (event.key === 'Tab' && ig.sheet) {
    const controls = Array.from(instagram.querySelectorAll('.ig-share-sheet button, .ig-share-sheet a, .ig-share-sheet input')).filter(element => element.offsetWidth);
    const index = controls.indexOf(document.activeElement);
    if (index === -1 || (event.shiftKey ? index === 0 : index === controls.length - 1)) {
      event.preventDefault();
      controls[event.shiftKey ? controls.length - 1 : 0].focus();
    }
  }
});

phoneMessenger.addEventListener('click', event => {
  const link = event.target.closest('[data-chat-reel]');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openInstagram('reels', reelIndex(link.dataset.chatReel), Number(link.dataset.reelStart) || 0, model.thread);
});

const directReel = reelForUrl(location.href);
if (directReel) openInstagram('reels', reelIndex(directReel.id), reelStartTime(location.href));
else if (new URL(location.href).searchParams.get('ig') === 'profile') openInstagram('profile');
