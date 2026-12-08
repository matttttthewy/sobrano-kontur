'use strict';

const photosApp = document.querySelector('#photos');
const galleryPhotos = [
  ["valletta", "Улочка в Валлетте"],
  ["s-charl", "Домик в швейцарских Альпах"],
  ["tulips", "Тюльпаны после дождя"],
  ["dog-by-water", "Собака у воды"],
  ["sourdough", "Домашний хлеб"],
  ["manhattan", "Вид на Манхэттен"],
  ["sidney-pier", "Причал на закате"],
  ["bearded-reedling", "Усатая синица"],
  ["drottningholm", "Дворец Дроттнингхольм"],
  ["panixersee", "Горный ручей у Паниксерзе"],
  ["window-cat", "Кот у старого окна"],
  ["asparagus-soup", "Суп из спаржи"],
  ["salzburg", "Старый Зальцбург"],
  ["dandelion", "Одуванчик"],
  ["mekong", "Лодка на Меконге"],
  ["nikiszowiec", "Двор с трубами в Катовице"],
  ["puppies", "Щенки на прогулке"],
  ["black-naped-monarch", "Голубая птица на ветке"],
  ["bangkok-bridge", "Мост в Бангкоке на рассвете"],
  ["beetroot", "Свёкла в корзине"],
  ["gyeongju-trees", "Деревья на холме в Кёнджу"],
  ["muscat", "Старый Маскат"],
  ["floating-leaves", "Жёлтые листья на воде"],
  ["bengal-kitten", "Бенгальский котёнок"],
  ["heathland", "Одинокое дерево на пустоши"],
  ["tarasp", "Замок Тарасп"],
  ["grilled-trout", "Форель на гриле"],
  ["rotterdam", "Набережная Роттердама"],
  ["butterfly", "Бабочка на васильке"],
  ["black-hooded-oriole", "Черноголовая иволга"],
  ["scuol", "Церковь в Скуоле"],
  ["golden-retriever", "Золотистый ретривер"],
  ["martigny", "Вид на Мартиньи"],
  ["kifli", "Рогалики из полбы"],
  ["cape-daisy", "Капская маргаритка"],
  ["harlech", "Башни замка Харлех"],
  ["chiffchaff", "Пеночка-теньковка"],
  ["schwabisch-hall", "Набережная в Швебиш-Халле"],
  ["gyeongju-sunset", "Закат над парком в Кёнджу"],
].map(([slug, label]) => ({ src: `photos/gallery/${slug}.webp`, label }));

const library = [
  ...galleryPhotos,
  { src: 'photos/video-tools.jpg', label: 'Инструменты для ИИ-видео', videoTools: true }
];

let photoIndex = null;
let photoPanel = null;
let photoSection = 'library';
let photoGridPosition = null;
let photoGesture = null;
let photoSelecting = false;
let photoSearch = '';
let photoCaption = '';
let photoRecipientSearch = '';
let photoTransfer = null;
const selectedPhotos = new Set();
const photoRecipients = new Set();

function photoIconButton(glyph, label, attrs = '') {
  return `<button type="button" class="photo-icon glass" aria-label="${label}" ${attrs}>${igIcon(glyph)}</button>`;
}

function photoIndices() {
  const query = photoSearch.trim().toLocaleLowerCase('ru');
  return library.flatMap((photo, index) => {
    const matchesSection = photoSection !== 'favorites' || photo.liked;
    return matchesSection && photo.label.toLocaleLowerCase('ru').includes(query) ? [index] : [];
  });
}

function photoTiles() {
  return photoIndices().map(index => {
    const photo = library[index];
    return `<button type="button" data-library-index="${index}"${photo.videoTools ? ' class="photos-tools-thumb"' : ''}${photoSelecting ? ` aria-pressed="${selectedPhotos.has(index)}"` : ''}
      aria-label="Открыть фото: ${escapeHtml(photo.label)}"><img src="${photo.src}" alt="" loading="lazy">${photoSelecting ? `<i>${selectedPhotos.has(index) ? '✓' : ''}</i>` : ''}</button>`;
  }).join('') || `<p class="photos-empty">${photoSection === 'favorites' ? 'Отметь снимок сердцем, чтобы он появился здесь.' : 'Снимки не найдены'}</p>`;
}

function photoGrid() {
  const sectionName = { library: 'Медиатека', collections: 'Коллекции', favorites: 'Избранное', search: 'Поиск' }[photoSection];
  const count = photoSelecting ? `Выбрано: ${selectedPhotos.size}` : `${photoIndices().length} объектов`;
  return `<header class="photos-library-head">
    <div><h2 tabindex="-1">${sectionName}</h2><p data-photo-count>${count}</p></div>
    ${photoIconButton('filter', 'Настройки медиатеки', 'data-photo-filter')}
    <button class="photos-select glass" type="button" data-photo-select>${photoSelecting ? 'Отменить' : 'Выбрать'}</button>
  </header>
  ${photoSection === 'search' ? `<label class="photo-search">${igIcon('search')}<input type="search" data-photo-search aria-label="Поиск фотографий" placeholder="Поиск" value="${escapeHtml(photoSearch)}"></label>` : ''}
  ${photoSection === 'collections' ? `<button type="button" class="photos-favorite-collection" data-photo-section="favorites">${igIcon('heart')} Избранное</button>` : ''}
  <div class="photos-grid" aria-label="Фотографии">${photoTiles()}</div>
  ${photoSelecting ? `<div class="photos-grid-actions">${photoIconButton('share','Поделиться выбранным','data-photo-share')}` +
    `<span>${selectedPhotos.size ? `Выбрано: ${selectedPhotos.size}` : 'Выбери снимки'}</span></div>` : `<div class="photos-bottom">
    <nav class="photos-nav glass" aria-label="Разделы Фото">
      <button type="button" data-photo-section="library" aria-pressed="${photoSection === 'library'}">${igIcon('image')}<span>Медиатека</span></button>
      <button type="button" data-photo-section="collections" aria-pressed="${['collections','favorites'].includes(photoSection)}">${igIcon('collections')}<span>Коллекции</span></button>
    </nav>${photoIconButton('search','Поиск фотографий','data-photo-section="search"')}</div>`}`;
}

function photoViewer() {
  const photo = library[photoIndex];
  return `<header class="photos-view-head">
      <button type="button" class="photo-icon glass" aria-label="Вернуться к фотографиям" data-photo-back>${icon('back')}</button>
      <div class="photos-view-title glass"><strong>${escapeHtml(photo.label)}</strong><small>${photoIndex + 1} из ${library.length}</small></div>
      ${photoIconButton('more', 'Сведения о фото', 'data-photo-info')}
    </header>
    <figure class="photos-viewer"><img src="${photo.src}" alt="${escapeHtml(photo.label)}" draggable="false"></figure>
    <div class="photos-filmstrip" aria-label="Другие фото">${photoIndices().map(index => {
      const item = library[index];
      return `<button type="button" data-library-index="${index}" aria-current="${index === photoIndex}" aria-label="${escapeHtml(item.label)}"><img src="${item.src}" alt="" loading="lazy"></button>`;
    }).join('')}</div>
    <div class="photos-view-actions">
      <button type="button" class="photos-share-button glass" data-photo-share>${igIcon('share')}<span>Поделиться</span></button>
      ${photoIconButton('heart','Отметить фото','data-photo-heart aria-pressed="' + Boolean(photo.liked) + '"')}
    </div>`;
}

function pickedPhotoCount() {
  return `Выбрано ${selectedPhotos.size} фото`;
}

function photoTargets() {
  const filter = photoRecipientSearch.trim().toLocaleLowerCase('ru');
  const recipients = [threads[1], threads[0], ...threads.slice(2)];
  return recipients.filter(thread => thread.name.toLocaleLowerCase('ru').includes(filter))
    .map(thread => `<button type="button" data-photo-recipient="${thread.id}" aria-pressed="${photoRecipients.has(thread.id)}">
      <span class="photos-recipient-avatar">${avatar(thread)}${photoRecipients.has(thread.id) ? '<i>✓</i>' : ''}</span><span>${escapeHtml(thread.name)}</span></button>`)
    .join('') || '<p class="photos-empty">Чаты не найдены</p>';
}

function photoTransferTitle() {
  return [...photoRecipients].map(id => threads.find(thread => thread.id === id)?.name).filter(Boolean).join(', ');
}

function photoSheetContent() {
  const photo = library[photoIndex ?? [...selectedPhotos][0]];
  if (photoPanel === 'filter') return `<div class="photos-sheet-options"><button data-photo-import>${igIcon('plus')} Добавить фото с устройства</button>
    <button data-photo-section="favorites">${igIcon('heart')} Избранное</button><button data-photo-section="library">${igIcon('image')} Показать все фото</button>
    <a class="photos-credits" href="credits.html#gallery" target="_blank" rel="noopener">Источники фотографий</a></div>`;
  if (photoPanel === 'info') return `<div class="photos-share-preview"><img src="${photo.src}" alt=""><strong>${escapeHtml(photo.label)}</strong></div>`;
  if (photoPanel === 'options') return `<div class="photos-sheet-options"><p>${pickedPhotoCount()}</p><p>Фото будут отправлены как изображения.</p><button data-photo-share-back>Вернуться к отправке</button></div>`;
  if (photoPanel === 'share') {
    const quick = ['sobrano','saved','julia','dasha'].map(id => threads.find(thread => thread.id === id));
    const apps = [['airdrop','AirDrop'],['chat','Сообщения'],['mail','Почта'],['inbox','Telegram']];
    const actions = [['copy','Скопировать фото'],['print','Напечатать'],['collections','В общий альбом'],['plus','В альбом']];
    return `<div class="photos-share-carousel" aria-label="Выбор снимков">${photoIndices().map(index => `<button type="button" data-photo-pick="${index}"
      aria-label="${escapeHtml(library[index].label)}" aria-pressed="${selectedPhotos.has(index)}"><img src="${library[index].src}" alt="" loading="lazy"><i>${selectedPhotos.has(index) ? '✓' : ''}</i></button>`).join('')}</div>
      <div class="photos-quick-share">${quick.map(thread => `<button type="button" data-photo-quick="${thread.id}"><span>${avatar(thread)}<small aria-hidden="true">${igIcon('inbox')}</small></span>${escapeHtml(thread.name)}</button>`).join('')}</div>
      <div class="photos-share-apps">${apps.map(([glyph,label]) => `<button type="button" ${label === 'Telegram' ? 'data-photo-telegram' : 'data-photo-local-tool'}><span data-photo-app-icon="${glyph}">${igIcon(glyph)}</span>${label}</button>`).join('')}</div>
      <div class="photos-share-apps photos-share-tools">${actions.map(([glyph,label]) => `<button type="button" ${glyph === 'copy' ? 'data-photo-copy' : 'data-photo-local-tool'}><span>${igIcon(glyph)}</span>${label}</button>`).join('')}</div>`;
  }
  if (photoPanel === 'progress') return `<div class="photos-transfer">
    <div class="photos-transfer-art" aria-hidden="true"><span>☁️</span><span>🐤</span><i>${photoTransfer.done ? '✓' : '▧'}</i></div>
    <strong>${photoTransfer.error ? 'Фото не отправилось' : photoTransfer.done ? 'Готово' : `Загрузка · ${photoTransfer.progress}%`}</strong>
    <progress max="100" value="${photoTransfer.progress}" aria-label="Ход загрузки"></progress>
    ${photoTransfer.done ? '<button type="button" class="photos-confirm" data-photo-open-chat>Открыть чат</button>' : ''}
    ${photoTransfer.error ? '<button type="button" class="photos-confirm" data-photo-telegram>Попробовать ещё раз</button>' : ''}
    </div>`;
  return `<label class="photo-search">${igIcon('search')}<input type="search" data-photo-recipient-search aria-label="Поиск чатов" placeholder="Поиск"
      value="${escapeHtml(photoRecipientSearch)}"></label>
    <div class="photos-targets" aria-label="Чаты для отправки">${photoTargets()}</div>
    <footer class="photos-send-footer">
      <label class="photos-caption glass"><input data-photo-caption aria-label="Подпись к фото" placeholder="Подпись…" value="${escapeHtml(photoCaption)}">${igIcon('smile')}</label>
      <button type="button" class="photos-confirm" data-photo-send ${photoRecipients.size && selectedPhotos.size ? '' : 'disabled'}>
        Отправить <i>${photoRecipients.size}</i></button>
    </footer>`;
}

function photoSheet() {
  if (!photoPanel) return '';
  const titles = { filter: 'Медиатека', info: 'Сведения о фото', options: 'Параметры', share: 'Поделиться фото', telegram: 'Поделиться', progress: 'Поделиться' };
  const title = titles[photoPanel];
  const chosen = library[[...selectedPhotos][0]];
  const subtitle = photoTransferTitle();
  return `<div class="photos-overlay" data-photo-dismiss></div>
    <section class="photos-sheet photos-sheet--${photoPanel}" role="dialog" aria-modal="true" aria-label="${title}">
      <header class="photos-sheet-head">
        <button type="button" class="photo-icon glass" data-photo-dismiss aria-label="Закрыть панель">${icon('close')}</button>
        ${photoPanel === 'share' ? `<div class="photos-share-summary">${chosen ? `<img src="${chosen.src}" alt="">` : ''}<div><h2>${pickedPhotoCount()}</h2>
          <button type="button" class="photos-select glass" data-photo-options>Параметры ${igIcon('chevron')}</button></div></div>`
          : `<div class="photos-sheet-title"><h2>${title}</h2>${subtitle && ['telegram','progress'].includes(photoPanel) ? `<p>${escapeHtml(subtitle)}</p>` : ''}</div>`}
        ${photoPanel === 'telegram' ? `<span class="photos-account">${igAvatar('misha')}</span>` : ''}
      </header>
      ${photoSheetContent()}<p class="photos-share-status" role="status" hidden></p>
    </section>`;
}

function renderPhotos() {
  const oldGrid = photosApp.querySelector('.photos-grid');
  if (oldGrid && !photosApp.hidden) photoGridPosition = oldGrid.scrollTop;
  const previous = photosApp.querySelector('.photos-sheet')?.className;
  const railScroll = photosApp.querySelector('.photos-share-carousel')?.scrollLeft;
  const targetScroll = photosApp.querySelector('.photos-targets')?.scrollTop;
  photosApp.innerHTML = `${statusBar()}${photoIndex === null ? photoGrid() : photoViewer()}${photoSheet()}
    <input type="file" accept="image/*" data-photo-input hidden><div class="photos-toast" role="status" hidden></div>`;
  photosApp.dataset.photoScreen = photoIndex === null ? 'library' : 'viewer';
  const grid = photosApp.querySelector('.photos-grid');
  if (grid) grid.scrollTop = photoGridPosition ?? grid.scrollHeight;
  const strip = photosApp.querySelector('.photos-filmstrip');
  const current = strip?.querySelector('[aria-current="true"]');
  if (current) strip.scrollLeft = current.offsetLeft - (strip.clientWidth - current.offsetWidth) / 2;
  const rail = photosApp.querySelector('.photos-share-carousel');
  if (rail) {
    requestAnimationFrame(() => {
      if (!rail.isConnected || photosApp.hidden) return;
      const selected = rail.querySelector('[aria-pressed="true"]');
      rail.scrollLeft = railScroll ?? (selected ? selected.offsetLeft - rail.clientWidth + selected.offsetWidth : 0);
    });
  }
  const targets = photosApp.querySelector('.photos-targets');
  if (targets && targetScroll) targets.scrollTop = targetScroll;
  const sheet = photosApp.querySelector('.photos-sheet');
  if (!photosApp.hidden && sheet && sheet.className !== previous) sheet.querySelector('[data-photo-dismiss]')?.focus({ preventScroll: true });
}

function openPhotos() {
  showPhoneApp('photos');
  if (!photosApp.firstElementChild) renderPhotos();
  photosApp.focus({ preventScroll: true });
}

function photoNotice(text) {
  const toast = photosApp.querySelector('.photos-share-status') || photosApp.querySelector('.photos-toast');
  if (!toast) return;
  toast.hidden = false;
  toast.textContent = text;
}

function openPhotoChat(id) {
  const thread = threads.find(item => item.id === id);
  showPhoneApp('messenger');
  Object.assign(model, { section: 'chats', folder: 'all', query: '', thread });
  render();
}

async function photoBlob(photo, signal) {
  if (photo.blob) return photo.blob;
  const response = await fetch(photo.src, { signal });
  if (!response.ok) throw new Error('Photo unavailable');
  return response.blob();
}

function paintPhotoProgress(transfer) {
  if (photoTransfer !== transfer || photoPanel !== 'progress') return;
  const progress = photosApp.querySelector('.photos-transfer progress');
  const heading = photosApp.querySelector('.photos-transfer strong');
  progress.value = transfer.progress;
  heading.textContent = `Загрузка · ${transfer.progress}%`;
}

async function sendLibraryPhoto() {
  if (!selectedPhotos.size || !photoRecipients.size || photoTransfer?.pending) return;
  const transfer = { pending: true, controller: new AbortController(), progress: 5 };
  photoTransfer = transfer;
  photoPanel = 'progress';
  renderPhotos();
  const recipients = [...photoRecipients];
  const indices = [...selectedPhotos];
  const caption = photoCaption.trim();
  const startedAt = performance.now();
  const timer = setInterval(() => {
    transfer.progress = Math.min(93, 5 + Math.floor((performance.now() - startedAt) / 14));
    paintPhotoProgress(transfer);
  }, 70);
  try {
    const media = await Promise.all(indices.map(async index => {
      const photo = library[index];
      const blob = await photoBlob(photo, transfer.controller.signal);
      const extension = photo.src.split('.').at(-1);
      return { type: 'photo', blob, name: photo.name || `${photo.label}.${extension}`, videoTools: photo.videoTools };
    }));
    await new Promise(resolve => setTimeout(resolve, Math.max(0, 1150 - (performance.now() - startedAt))));
    if (transfer.controller.signal.aborted) return;
    deliverConversationMessages(recipients.flatMap(threadId => media.map((item, index) => ({
      threadId, text: index === 0 ? caption : '', media: item, date: Date.now()
    }))));
    transfer.progress = 100;
    transfer.done = true;
  } catch {
    if (!transfer.controller.signal.aborted) transfer.error = true;
  } finally {
    clearInterval(timer);
    transfer.pending = false;
    if (photoTransfer === transfer) {
      renderPhotos();
      if (transfer.done && recipients.length === 1) {
        setTimeout(() => {
          if (photoTransfer === transfer && photoPanel === 'progress' && !photosApp.hidden) openPhotoChat(recipients[0]);
        }, 1550);
      }
    }
  }
}

function dismissPhotoPanel() {
  photoTransfer?.controller.abort();
  photoTransfer = null;
  photoPanel = null;
  renderPhotos();
}

function stepPhoto(direction) {
  const indices = [...new Set([...photoIndices(), photoIndex])].sort((a,b) => a - b);
  const next = indices[indices.indexOf(photoIndex) + direction];
  if (next === undefined) return;
  photoIndex = next;
  renderPhotos();
}

function refreshPhotoPicks() {
  photosApp.querySelectorAll('[data-library-index][aria-pressed], [data-photo-pick]').forEach(button => {
    const picked = selectedPhotos.has(Number(button.dataset.photoPick ?? button.dataset.libraryIndex));
    button.setAttribute('aria-pressed', String(picked));
    button.querySelector('i').textContent = picked ? '✓' : '';
  });
  const title = photosApp.querySelector('.photos-share-summary h2');
  if (title) {
    title.textContent = pickedPhotoCount();
    const image = photosApp.querySelector('.photos-share-summary img');
    if (image && selectedPhotos.size) image.src = library[[...selectedPhotos][0]].src;
    if (image) image.hidden = !selectedPhotos.size;
  }
  const count = photosApp.querySelector('[data-photo-count]');
  const action = photosApp.querySelector('.photos-grid-actions > span');
  if (photoSelecting && count) count.textContent = `Выбрано: ${selectedPhotos.size}`;
  if (action) action.textContent = selectedPhotos.size ? `Выбрано: ${selectedPhotos.size}` : 'Выбери снимки';
}

function selectPhoto(index) {
  if (selectedPhotos.has(index)) selectedPhotos.delete(index);
  else selectedPhotos.add(index);
  refreshPhotoPicks();
}

photosLauncher.addEventListener('click', openPhotos);
photosApp.addEventListener('click', event => {
  const button = event.target.closest('button, [data-photo-dismiss]');
  if (!button) return;
  const data = button.dataset;
  if ('photoDismiss' in data) return dismissPhotoPanel();
  if ('photoImport' in data) return photosApp.querySelector('[data-photo-input]').click();
  if ('photoSend' in data) return void sendLibraryPhoto();
  if ('photoOpenChat' in data) return openPhotoChat([...photoRecipients][0]);
  if ('photoLocalTool' in data) return photoNotice('В этом демо снимками можно поделиться через Telegram.');
  if ('photoCopy' in data) {
    const photo = library[[...selectedPhotos][0]];
    if (!photo) return photoNotice('Сначала выбери фото.');
    const canvas = document.createElement('canvas');
    const copy = async () => {
      const bitmap = await createImageBitmap(await photoBlob(photo));
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      canvas.getContext('2d').drawImage(bitmap, 0, 0);
      bitmap.close();
      return new Promise(resolve => canvas.toBlob(resolve));
    };
    if (!navigator.clipboard?.write || typeof ClipboardItem !== 'function') return photoNotice('Копирование фото недоступно в браузере.');
    void navigator.clipboard.write([new ClipboardItem({ 'image/png': copy() })])
      .then(() => photoNotice('Фото скопировано.'), () => photoNotice('Не удалось скопировать фото.'));
    return;
  }
  if ('photoHeart' in data) {
    const photo = library[photoIndex];
    photo.liked = !photo.liked;
    button.setAttribute('aria-pressed', String(photo.liked));
    return;
  }
  if (data.photoPick !== undefined) return selectPhoto(Number(data.photoPick));
  if (data.libraryIndex !== undefined) {
    const index = Number(data.libraryIndex);
    if (photoSelecting && photoIndex === null) return selectPhoto(index);
    photoIndex = index;
    photoPanel = null;
  }
  if (data.photoSection) {
    photoSection = data.photoSection;
    photoSearch = '';
    photoPanel = null;
    photoIndex = null;
    const grid = photosApp.querySelector('.photos-grid');
    if (grid) grid.scrollTop = 0;
    photoGridPosition = 0;
  }
  if ('photoSelect' in data) {
    photoSelecting = !photoSelecting;
    selectedPhotos.clear();
  }
  if ('photoBack' in data) photoIndex = null;
  if ('photoShare' in data) {
    if (photoIndex !== null) {
      selectedPhotos.clear();
      selectedPhotos.add(photoIndex);
    }
    if (!selectedPhotos.size) return photoNotice('Сначала выбери фото.');
    photoRecipients.clear();
    photoCaption = '';
    photoRecipientSearch = '';
    photoPanel = 'share';
  }
  if ('photoTelegram' in data || data.photoQuick) {
    if (!selectedPhotos.size) return photoNotice('Сначала выбери фото.');
    if (data.photoQuick) photoRecipients.add(data.photoQuick);
    photoPanel = 'telegram';
  }
  if (data.photoRecipient) {
    if (photoRecipients.has(data.photoRecipient)) photoRecipients.delete(data.photoRecipient);
    else photoRecipients.add(data.photoRecipient);
  }
  if ('photoInfo' in data) photoPanel = 'info';
  if ('photoFilter' in data) photoPanel = 'filter';
  if ('photoOptions' in data) photoPanel = 'options';
  if ('photoShareBack' in data) photoPanel = 'share';
  renderPhotos();
  if (data.photoRecipient) photosApp.querySelector(`[data-photo-recipient="${data.photoRecipient}"]`)?.focus({ preventScroll: true });
  if (data.photoSection === 'search') photosApp.querySelector('[data-photo-search]')?.focus();
});
photosApp.addEventListener('input', event => {
  const field = event.target;
  if (field.matches('[data-photo-caption]')) photoCaption = field.value;
  if (field.matches('[data-photo-recipient-search]')) {
    photoRecipientSearch = field.value;
    photosApp.querySelector('.photos-targets').innerHTML = photoTargets();
  }
  if (field.matches('[data-photo-search]')) {
    photoSearch = field.value;
    photosApp.querySelector('.photos-grid').innerHTML = photoTiles();
    photosApp.querySelector('[data-photo-count]').textContent = `${photoIndices().length} объектов`;
  }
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
    if (photoPanel) return dismissPhotoPanel();
    if (photoIndex === null) return leavePhoneApp();
    photoIndex = null;
    renderPhotos();
  }
  if (!photoPanel && photoIndex !== null && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
    event.preventDefault();
    stepPhoto(event.key === 'ArrowRight' ? 1 : -1);
  }
  if (event.key === 'Tab' && photoPanel && event.target !== phoneHome) {
    const sheet = photosApp.querySelector('.photos-sheet');
    const controls = [...sheet.querySelectorAll('button:not(:disabled), input')];
    const focused = controls.indexOf(document.activeElement);
    if (focused === -1 || (event.shiftKey ? focused === 0 : focused === controls.length - 1)) {
      event.preventDefault();
      controls[event.shiftKey ? controls.length - 1 : 0]?.focus();
    }
  }
});
