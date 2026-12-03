'use strict';

const photosApp = document.querySelector('#photos');
const library = [
  { src: 'reels/night-out.jpg', label: 'Город вечером' },
  { src: 'photos/evening-street.jpg', label: 'Прогулка по вечерней улице' },
  { src: 'reels/dinner-moment.jpg', label: 'Вечер за столом' },
  { src: 'photos/dinner-detail.jpg', label: 'Момент за ужином' },
  { src: 'reels/no-gossip.jpg', label: 'Кадр из короткого видео' },
  { src: 'reels/video-ideas.jpg', label: 'Идеи для ролика' },
  { src: 'photos/studio-detail.jpg', label: 'Кадр из студии' },
  { src: 'bot-cover.jpg', label: 'Заметки к ролику' },
  { src: 'reels/claude-youtube.jpg', label: 'Раскадровка' },
  { src: 'photos/editor-detail.jpg', label: 'Пример работы с референсом' },
  { src: 'reels/claude-code.jpg', label: 'Пример монтажа' },
  { src: 'photos/video-tools.jpg', label: 'Инструменты для ИИ-видео', videoTools: true }
];

let photoIndex = null;
let photoPanel = null;
let photoSection = 'library';
let photoGridPosition = null;
let photoSending = false;
let photoGesture = null;

function photoIconButton(glyph, label, attrs) {
  return `<button type="button" class="photo-icon glass" aria-label="${label}" ${attrs}>${igIcon(glyph)}</button>`;
}

function photoIndices() {
  return library.flatMap((photo, index) => photoSection === 'library' || photo.liked ? [index] : []);
}

function photoGrid() {
  const indices = photoIndices();
  return `<header class="photos-library-head">
      <div><h2 tabindex="-1">${photoSection === 'library' ? 'Фото' : 'Избранное'}</h2><p>${photoSection === 'library' ? 'Медиатека' : 'Отмеченные снимки'}</p></div>
      ${photoIconButton('plus', 'Добавить фото с устройства', 'data-photo-import')}
    </header>
    <div class="photos-grid" aria-label="Фотографии">${indices.map(index => {
      const photo = library[index];
      return `<button type="button" data-library-index="${index}"${photo.videoTools ? ' class="photos-tools-thumb"' : ''} aria-label="Открыть фото: ${escapeHtml(photo.label)}"><img src="${photo.src}" alt=""></button>`;
    }).join('') || '<p class="photos-empty">Отметь снимок сердцем, чтобы он появился здесь.</p>'}</div>
    <nav class="photos-nav glass" aria-label="Разделы Фото">
      <button type="button" data-photo-section="library" aria-pressed="${photoSection === 'library'}">${icon('camera')}<span>Медиатека</span></button>
      <button type="button" data-photo-section="favorites" aria-pressed="${photoSection === 'favorites'}">${igIcon('heart')}<span>Избранное</span></button>
    </nav>`;
}

function photoViewer() {
  const photo = library[photoIndex];
  const indices = photoIndices();
  return `<header class="photos-view-head">
      <button type="button" class="photo-icon glass" aria-label="Вернуться к фотографиям" data-photo-back>${icon('back')}</button>
      <div class="photos-view-title glass"><strong>${escapeHtml(photo.label)}</strong><small>${photoIndex + 1} из ${library.length}</small></div>
      ${photoIconButton('more', 'Сведения о фото', 'data-photo-info')}
    </header>
    <figure class="photos-viewer"><img src="${photo.src}" alt="${escapeHtml(photo.label)}" draggable="false"></figure>
    <div class="photos-filmstrip" aria-label="Другие фото">${indices.map(index => {
      const item = library[index];
      return `<button type="button" data-library-index="${index}" aria-current="${index === photoIndex}" aria-label="${escapeHtml(item.label)}"><img src="${item.src}" alt=""></button>`;
    }).join('')}</div>
    <div class="photos-view-actions">
      <button type="button" class="photos-share-button glass" data-photo-share>${igIcon('share')}<span>Поделиться</span></button>
      ${photoIconButton('heart','Отметить фото','data-photo-heart aria-pressed="' + Boolean(photo.liked) + '"')}
    </div>`;
}

function photoSheet() {
  const photo = library[photoIndex];
  if (!photoPanel || !photo) return '';
  const close = `<button type="button" class="photo-icon glass" data-photo-dismiss aria-label="Закрыть панель">${icon('close')}</button>`;
  const target = photoPanel === 'telegram';
  const confirm = photoPanel === 'confirm';
  const info = photoPanel === 'info';
  const title = info ? 'Сведения о фото' : target ? 'Куда отправить?' : confirm ? 'Отправить в «Собрано»' : 'Поделиться фото';
  const recipient = avatar(threads.find(thread => thread.id === 'sobrano'));
  const detail = `<div class="photos-share-preview"><img src="${photo.src}" alt=""><div><strong>${escapeHtml(photo.label)}</strong><small>${confirm ? '1 фотография для «Собрано»' : '1 фотография'}</small></div></div>`;
  const picker = `<button type="button" class="photos-telegram-target" data-photo-target>${recipient}
    <span><strong>Собрано</strong><small>бот</small></span><i aria-hidden="true">›</i></button>`;
  const apps = `<div class="photos-share-apps"><button type="button" data-photo-telegram><span class="photos-telegram-icon">${icon('send')}</span>Telegram</button></div>`;
  return `<div class="photos-overlay" data-photo-dismiss></div>
    <section class="photos-sheet" role="dialog" aria-modal="true" aria-label="${title}">
      <header class="photos-sheet-head"><h2>${title}</h2>${close}</header>
      ${detail}
      ${info ? '' : target ? picker : confirm ? '<button type="button" class="photos-confirm" data-photo-send>Отправить фото</button>' : apps}
      <p class="photos-share-status" role="status" hidden></p>
    </section>`;
}

function renderPhotos() {
  photosApp.innerHTML = `${statusBar()}${photoIndex === null ? photoGrid() : photoViewer()}${photoSheet()}
    <input type="file" accept="image/*" data-photo-input hidden>
    <div class="photos-toast" role="status" hidden></div>
    <button type="button" class="ig-phone-home" data-photo-home aria-label="Выйти на рабочий стол"><span></span></button>`;
  const grid = photosApp.querySelector('.photos-grid');
  if (grid) grid.scrollTop = photoGridPosition ?? grid.scrollHeight;
  const strip = photosApp.querySelector('.photos-filmstrip');
  const current = strip?.querySelector('[aria-current="true"]');
  if (current) strip.scrollLeft = current.offsetLeft - (strip.clientWidth - current.offsetWidth) / 2;
  if (photoPanel) (photosApp.querySelector('.photos-sheet button:not([data-photo-dismiss])') ||
    photosApp.querySelector('.photos-sheet button'))?.focus({ preventScroll: true });
}

function openPhotos() {
  if (!phoneMessenger.hidden) goHome();
  if (!instagram.hidden) closeInstagram();
  photoIndex = null;
  photoPanel = null;
  photoSection = 'library';
  photoGridPosition = null;
  photosApp.hidden = false;
  launcher.hidden = true;
  instagramLauncher.hidden = true;
  photosLauncher.hidden = true;
  photosLauncher.setAttribute('aria-expanded', 'true');
  renderPhotos();
  photosApp.querySelector('h2')?.focus({ preventScroll: true });
}

function closePhotos() {
  photosApp.hidden = true;
  photosApp.replaceChildren();
  photosLauncher.hidden = false;
  photosLauncher.setAttribute('aria-expanded', 'false');
  instagramLauncher.hidden = false;
  launcher.hidden = false;
  photoPanel = null;
  photoGesture = null;
  photosLauncher.focus({ preventScroll: true });
}

function photoNotice(text) {
  const toast = photosApp.querySelector('.photos-share-status') || photosApp.querySelector('.photos-toast');
  if (!toast) return;
  toast.hidden = false;
  toast.textContent = text;
}

async function sendLibraryPhoto() {
  const photo = library[photoIndex];
  if (!photo || photoSending) return;
  photoSending = true;
  photoNotice('Отправляю в «Собрано»…');
  const control = photosApp.querySelector('[data-photo-send]');
  control.disabled = true;
  try {
    let blob = photo.blob;
    if (!blob) {
      const response = await fetch(photo.src);
      if (!response.ok) throw new Error('Photo unavailable');
      blob = await response.blob();
    }
    const media = { type: 'photo', blob, name: photo.name || `${photo.label}.jpg`, videoTools: photo.videoTools };
    deliverConversationMessages([{ threadId: 'sobrano', text: '', media, date: Date.now() }]);
    if (!control.isConnected) return;
    closePhotos();
    launcher.hidden = true;
    instagramLauncher.hidden = true;
    photosLauncher.hidden = true;
    launcher.setAttribute('aria-expanded', 'true');
    phoneMessenger.hidden = false;
    Object.assign(model, { section: 'chats', folder: 'all', query: '', thread: threads.find(thread => thread.id === 'sobrano') });
    render();
  } catch {
    if (control.isConnected) photoNotice('Фото не отправилось. Попробуй ещё раз.');
  } finally {
    if (control.isConnected) control.disabled = false;
    photoSending = false;
  }
}

function stepPhoto(direction) {
  let indices = photoIndices();
  if (!indices.includes(photoIndex)) indices = [...indices, photoIndex].sort((a, b) => a - b);
  const next = indices[indices.indexOf(photoIndex) + direction];
  if (next === undefined) return;
  photoIndex = next;
  renderPhotos();
}

photosLauncher.addEventListener('click', openPhotos);
photosApp.addEventListener('click', event => {
  const action = event.target.closest('button, [data-photo-dismiss]');
  if (!action) return;
  const data = action.dataset;
  if ('photoHome' in data) return closePhotos();
  if ('photoImport' in data) return photosApp.querySelector('[data-photo-input]').click();
  if ('photoSend' in data) return void sendLibraryPhoto();
  if ('photoHeart' in data) {
    const photo = library[photoIndex];
    photo.liked = !photo.liked;
    action.setAttribute('aria-pressed', String(photo.liked));
    return;
  }
  if ('libraryIndex' in data) {
    if (photoIndex === null) photoGridPosition = photosApp.querySelector('.photos-grid').scrollTop;
    photoIndex = Number(data.libraryIndex);
    photoPanel = null;
  }
  if (data.photoSection) {
    photoSection = data.photoSection;
    photoGridPosition = null;
  }
  if ('photoBack' in data) photoIndex = null;
  if ('photoShare' in data) photoPanel = 'share';
  if ('photoTelegram' in data) photoPanel = 'telegram';
  if ('photoTarget' in data) photoPanel = 'confirm';
  if ('photoInfo' in data) photoPanel = 'info';
  if ('photoDismiss' in data) photoPanel = null;
  renderPhotos();
});
photosApp.addEventListener('change', event => {
  if (!event.target.matches('[data-photo-input]')) return;
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  if (!file.type.startsWith('image/') || file.size > PHOTO_LIMIT) return photoNotice('Выбери изображение размером до 12 МБ.');
  library.push({ name: file.name, label: file.name, blob: file, src: URL.createObjectURL(file) });
  photoIndex = library.length - 1;
  photoSection = 'library';
  photoGridPosition = null;
  photoPanel = null;
  renderPhotos();
});
photosApp.addEventListener('pointerdown', event => {
  if (photoPanel || !event.isPrimary || event.button !== 0 || !event.target.closest('.photos-viewer')) return;
  photoGesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
  photosApp.setPointerCapture(event.pointerId);
});
photosApp.addEventListener('pointercancel', () => { photoGesture = null; });
photosApp.addEventListener('pointerup', event => {
  if (!photoGesture || event.pointerId !== photoGesture.id) return;
  const dx = event.clientX - photoGesture.x;
  const dy = event.clientY - photoGesture.y;
  photoGesture = null;
  if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy) * 1.4) stepPhoto(dx < 0 ? 1 : -1);
});
document.addEventListener('keydown', event => {
  if (photosApp.hidden) return;
  if (event.key === 'Escape') {
    if (photoPanel) photoPanel = null;
    else if (photoIndex !== null) photoIndex = null;
    else return closePhotos();
    renderPhotos();
  }
  if (!photoPanel && photoIndex !== null && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
    event.preventDefault();
    stepPhoto(event.key === 'ArrowRight' ? 1 : -1);
  }
  if (event.key === 'Tab' && photoPanel) {
    const controls = [...photosApp.querySelectorAll('.photos-sheet button:not(:disabled)')];
    const focused = controls.indexOf(document.activeElement);
    if (focused === -1 || (event.shiftKey ? focused === 0 : focused === controls.length - 1)) {
      event.preventDefault();
      controls[event.shiftKey ? controls.length - 1 : 0]?.focus();
    }
  }
});
