'use strict';

const igAccount = { handle: 'mattt_ttthew', name: 'Matthew', bio: '24.06' };
const igPeople = [
  { id: 'misha', name: 'Миша Орлов', preview: 'Отправлено 2 ч. назад', note: 'Есть идея для нового видео' },
  { id: 'lena', name: 'Лена Морозова', preview: '4 новых сообщения', time: '3 ч.', unread: true, note: 'Сейчас за кадром 🫠' },
  { id: 'oleg', name: 'Олег Белов', preview: 'Отправлено 3 ч. назад', note: 'В поиске хорошего света' },
  { id: 'dasha', name: 'Даша Волкова', preview: 'Отправила вам ролик', time: '7 ч.', unread: true },
  { id: 'lena', name: 'Студия 18', preview: 'Сейчас в сети', online: true },
  { id: 'oleg', name: 'Городские выходные', preview: 'Когда отправлено: среда' },
  { id: 'dasha', name: 'Киноклуб', preview: 'Понравилось ваше сообщение', time: '1 дн.' }
];
const igSearchStats = ['48 тыс.', '31 тыс.', '19 тыс.', '74 тыс.', '62 тыс.', '37 тыс.'];
const igScreenState = {
  search: '', profileTab: 'posts', inboxQuery: '', inboxFilter: 'messages',
  person: null, messages: new Map(), comments: new Map(), likedComments: new Set(),
  interest: new Map(), reposted: new Set()
};
const igQuickEmojis = ['❤️','🙌','🔥','👏','😢','😍','😮','😂'];

function igSearchField(label, attrs, value = '') {
  return `<label class="ig-screen-search">${igIcon('search')}<input type="search" aria-label="${label}" placeholder="Поиск" ${attrs}
    value="${escapeHtml(value)}" autocomplete="off"></label>`;
}

function igMediaGrid(items, showViews = false) {
  return items.length ? items.map(({ reel, src, count }) => `<button type="button" class="ig-media-tile" data-open-reel="${reel.id}"
    aria-label="Открыть Reels: ${escapeHtml(reel.caption)}"><img src="${src || `reels/${reel.id}.jpg`}" alt="" loading="lazy">
    ${showViews ? `<span>${igIcon('view')} ${count || igCountFormatter.format(reel.likes)}</span>` : `<i>${igIcon('collections')}</i>`}</button>`).join('')
    : '<p class="ig-grid-empty">Здесь пока пусто</p>';
}

function igExploreItems() {
  const filter = igScreenState.search.trim().toLocaleLowerCase('ru');
  const matches = reelMedia.filter(reel => `${reel.caption} ${reel.author}`.toLocaleLowerCase('ru').includes(filter));
  if (filter) return matches.map(reel => ({ reel }));
  return [0,1,3].flatMap(still => matches.map((reel, index) => ({
    reel, count: igSearchStats[index],
    src: still ? `photos/stills/${reel.id}-${still}.jpg` : undefined
  })));
}

function igExplore() {
  const saved = ig.view === 'saved';
  return `<header class="ig-explore-head">${saved ? `<h2>Сохранённое</h2>${igButton('close','Закрыть сохранённое','data-ig-page="search"')}`
    : igSearchField('Поиск роликов','data-ig-explore',igScreenState.search) + igButton('bookmark','Сохранённое','data-ig-page="saved"')}</header>
    <div class="ig-content-scroll"><div class="ig-media-grid" data-ig-explore-grid>${igMediaGrid(saved ? reelMedia.filter(reel => ig.saved.has(reel.id)).map(reel => ({ reel })) : igExploreItems(), !saved)}</div></div>`;
}

function igInboxRows() {
  const query = igScreenState.inboxQuery.trim().toLocaleLowerCase('ru');
  return igPeople.map((person, index) => ({ person, index })).filter(({ person }) => {
    return person.name.toLocaleLowerCase('ru').includes(query) && (igScreenState.inboxFilter === 'messages' || person.unread);
  }).map(({ person, index }) => {
    const last = igScreenState.messages.get(index)?.at(-1);
    const unread = person.unread && !last;
    return `<button type="button" class="ig-inbox-row${unread ? ' is-unread' : ''}" data-ig-person="${index}">
      <span class="ig-inbox-avatar">${igAvatar(person.id)}${person.online ? '<i></i>' : ''}</span>
      <span><strong>${person.name}</strong><small>${last ? escapeHtml(last) : person.preview}${person.time && !last ? ` <i>· ${person.time}</i>` : ''}</small></span>
      ${unread ? '<b aria-label="Непрочитанное"></b>' : ''}</button>`;
  }).join('') || '<p class="ig-grid-empty">Сообщения не найдены</p>';
}

function igInbox() {
  if (igScreenState.person !== null) return igDirectChat();
  const notes = [{ id: 'misha', name: 'Ваша заметка', note: 'Вот интересно…' }, ...igPeople.filter(person => person.note)];
  return `<header class="ig-top ig-inbox-head"><span></span><h2>${igAccount.handle} ${igIcon('down')}</h2>${igButton('compose','Новое сообщение','data-ig-focus-inbox')}</header>
    <div class="ig-content-scroll ig-inbox-scroll">
      ${igSearchField('Поиск сообщений','data-ig-inbox-search',igScreenState.inboxQuery)}
      <div class="ig-notes" aria-label="Заметки">${notes.map((person,index) => `<div><span class="ig-note-card">${person.note}</span>${igAvatar(person.id)}<small>${person.name}</small>${!index ? '<small class="ig-note-broadcast">Передача места</small>' : ''}</div>`).join('')}</div>
      <div class="ig-inbox-tabs"><button type="button" data-ig-inbox-filter="messages" aria-pressed="${igScreenState.inboxFilter === 'messages'}">Сообщения</button><button type="button" data-ig-inbox-filter="requests" aria-pressed="${igScreenState.inboxFilter === 'requests'}">Запросы</button></div>
      <div data-ig-inbox-rows>${igInboxRows()}</div>
    </div>`;
}

function igDirectChat() {
  const index = igScreenState.person;
  const person = igPeople[index];
  const messages = igScreenState.messages.get(index) || [];
  return `<header class="ig-top ig-direct-head">${igButton('chevronLeft','Вернуться к сообщениям','data-ig-inbox-back')}
    <h2>${igAvatar(person.id)}${person.name}</h2><span></span></header>
    <div class="ig-content-scroll ig-direct-log" aria-label="Переписка">
      <p>${person.preview}</p>${messages.map(message => `<p class="ig-direct-sent">${escapeHtml(message)}</p>`).join('')}
    </div>
    <form class="ig-direct-compose" data-ig-direct-form><input name="message" aria-label="Сообщение" placeholder="Сообщение…" required maxlength="800">
      <button type="submit" aria-label="Отправить сообщение">${igIcon('inbox')}</button></form>`;
}

function igProfile() {
  const tab = igScreenState.profileTab;
  const items = (tab === 'tagged' ? [] : tab === 'reposted' ? reelMedia.filter(reel => igScreenState.reposted.has(reel.id))
    : tab === 'reels' ? reelMedia : [...reelMedia].reverse()).map((reel,index) => ({
      reel, src: tab === 'posts' && index < 3 ? `photos/stills/${reel.id}-3.jpg` : undefined
    }));
  const tabs = [['posts','grid','Публикации'],['reels','reels','Ролики'],['reposted','repost','Репосты'],['tagged','tagged','Отметки']];
  return `<header class="ig-top ig-profile-head">${igButton('plus','Создать','data-ig-page="create"')}
    <h2>${igAccount.handle} ${igIcon('down')}</h2>
    <div>${igButton('threads','Уведомления','data-ig-page="activity"')}${igButton('menu','Меню профиля','data-ig-extra="profile-menu"')}</div></header>
    <div class="ig-content-scroll">
      <div class="ig-profile-card">
        <div class="ig-profile-main">
          <button type="button" class="ig-profile-avatar" data-ig-page="story" aria-label="Ваша история">${igAvatar('misha')}<i>+</i><small>Ищу вдохновение…</small></button>
          <div class="ig-profile-data"><strong>${escapeHtml(igAccount.name)}</strong>
            <div class="ig-profile-counts"><div><b>9</b><span>публикации</span></div><div><b>438</b><span>подписчики</span></div><div><b>663</b><span>подписки</span></div></div>
          </div>
        </div>
        <p>${escapeHtml(igAccount.bio)}</p>
        <div class="ig-profile-bubble">${igIcon('threads')} ${igAccount.handle}</div>
        <div class="ig-profile-actions"><button type="button" data-ig-extra="edit-profile">Редактировать профиль</button><button type="button" data-ig-profile-share>Поделиться профилем</button></div>
        <div class="ig-profile-highlights"><button type="button" data-ig-page="story"><span>${igIcon('plus')}</span>Добавить</button>
          <button type="button" data-ig-page="story"><span><img src="photos/evening-street.jpg" alt=""></span>✨</button></div>
      </div>
      <div class="ig-profile-tabs" aria-label="Материалы профиля">${tabs.map(([id,glyph,label]) =>
        `<button type="button" data-ig-profile-tab="${id}" aria-label="${label}" aria-pressed="${tab === id}">${igIcon(glyph)}</button>`).join('')}</div>
      <div class="ig-media-grid" data-ig-profile-grid>${igMediaGrid(items, tab === 'reels')}</div>
    </div>`;
}

function igCommentList(reel) {
  const topics = [
    ['misha','misha.frames','Очень нравится, как здесь меняется настроение ✨','4 ч.',41],
    [reel.avatar,reel.author,'@misha.frames спасибо! Рад, что заметили 🙌','4 ч.',3,true],
    ['lena','lena.in.motion','Свет и первые секунды — 🔥','2 ч.',12],
    ['dasha','dasha.daily','Сохранила, хочу потом пересмотреть','1 ч.',2],
    ['oleg','studio.motion','Классный ритм, особенно в конце','45 мин.',4]
  ];
  return [...topics.map(([avatar, name, text, time, likes, nested], index) => ({
    avatar, name, text, time, likes, nested, id: `${reel.id}-${index}`
  })), ...(igScreenState.comments.get(reel.id) || [])].map(comment => {
    const liked = igScreenState.likedComments.has(comment.id);
    return `<article class="ig-comment${comment.nested ? ' is-reply' : ''}">
      ${igAvatar(comment.avatar)}
      <div><strong>${escapeHtml(comment.name)}</strong> <small>${comment.time}${comment.nested ? ' · Автор' : ''}</small>
        <p>${escapeHtml(comment.text)}</p><button type="button" data-ig-comment-reply="${escapeHtml(comment.name)}">Ответить</button></div>
      <button type="button" class="ig-comment-like" aria-label="Нравится комментарий" aria-pressed="${liked}" data-ig-comment-like="${comment.id}">${igIcon('heart')}<small>${comment.likes + Number(liked) || ''}</small></button></article>`;
  }).join('');
}

function igSheetMenu(type, reel) {
  if (type === 'comments') return `<div class="ig-comments-list" aria-label="Обсуждение">${igCommentList(reel)}</div>
    <div class="ig-comment-emojis">${igQuickEmojis.map(emoji => `<button type="button" data-ig-comment-emoji="${emoji}">${emoji}</button>`).join('')}</div>
    <form class="ig-comment-compose" data-ig-comment-form>${igAvatar('misha')}<label><input name="comment" aria-label="Комментарий" placeholder="Присоединяйтесь к обсуждению…" required maxlength="400">
      <button type="submit" aria-label="Отправить комментарий">${igIcon('inbox')}</button></label></form>`;
  if (type === 'edit-profile') return `<h2>Редактировать профиль</h2><form class="ig-profile-form" data-ig-profile-form>
    <label>Имя<input name="name" maxlength="35" value="${escapeHtml(igAccount.name)}" required></label>
    <label>Описание<input name="bio" maxlength="80" value="${escapeHtml(igAccount.bio)}"></label><button type="submit">Готово</button></form>`;
  const row = (glyph,label,action) => {
    const preference = ['interest','disinterest'].includes(action) ? ` aria-pressed="${igScreenState.interest.get(reel.id) === (action === 'interest')}"` : '';
    return `<button type="button" data-ig-option="${action}"${preference}${action === 'report' ? ' class="ig-warning"' : ''}>${igIcon(glyph)}<span>${label}</span></button>`;
  };
  const group = (...rows) => `<div class="ig-option-group">${rows.join('')}</div>`;
  if (type === 'profile-menu') return `<h2>Профиль</h2>${group(row('bookmark','Сохранённое','saved'),row('reels','Твои ролики','profile-reels'))}`;
  if (type === 'loop') {
    const muted = instagram.querySelector('.ig-reel:not([inert]) video')?.muted ?? ig.muted;
    return `<h2>Воспроизведение</h2>${group(row('play','Продолжить воспроизведение','play'),row(muted ? 'mute' : 'sound',muted ? 'Включить звук' : 'Выключить звук','sound'))}`;
  }
  return group('<h2>Создано с помощью Edits</h2>',row('repost','Ремикс и цепочка','remix'),row('reels','Использовать как шаблон','template'),
    `<button type="button" data-ig-option="sound">${igAvatar(reel.avatar)}<span>Оригинальное аудио · ${reel.author}<small>Аудио</small></span></button>`,
    row('instagramEdits','Установить Edits','edits'))
    + group(row('play','Воспроизведение','loop'))
    + group(row('info','Почему вы видите эту публикацию','why'),row('check','Интересует','interest'),
      row('close','Не интересует','disinterest'), row('report','Пожаловаться','report'));
}

function openIgExtra(type, reel, origin) {
  if (ig.sheet) closeIgShare();
  const player = instagram.querySelector('.ig-reel:not([inert]) video');
  const resume = player && !player.paused;
  if (type !== 'comments') reelView?.pause();
  sheetReturnFocus = origin;
  ig.sheet = { type, reel, resume };
  const label = { comments: 'Комментарии', options: 'Действия с роликом', loop: 'Воспроизведение', 'profile-menu': 'Меню профиля', 'edit-profile': 'Редактировать профиль' }[type];
  instagram.insertAdjacentHTML('beforeend', `<div class="ig-share-backdrop" data-ig-close></div>
    <section class="ig-share-sheet ig-extra-sheet${type === 'comments' ? ' ig-comments-sheet' : ''}" role="dialog" aria-modal="true" aria-label="${label}">
    <button type="button" class="ig-share-handle" data-ig-close aria-label="Закрыть ${label.toLocaleLowerCase('ru')}"><i></i></button>
    ${igSheetMenu(type,reel)}</section>`);
  instagram.querySelector('.ig-share-handle').focus({ preventScroll: true });
}

function updateIgDiscussion(scrollToEnd = false) {
  const list = instagram.querySelector('.ig-comments-list');
  const position = list.scrollTop;
  list.innerHTML = igCommentList(ig.sheet.reel);
  list.scrollTop = scrollToEnd ? list.scrollHeight : position;
}

function handleIgScreenClick(button) {
  const data = button.dataset;
  if ('igFocusInbox' in data) instagram.querySelector('[data-ig-inbox-search]')?.focus();
  else if (data.igInboxFilter) {
    igScreenState.inboxFilter = data.igInboxFilter;
    button.parentElement.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed',String(item === button)));
    instagram.querySelector('[data-ig-inbox-rows]').innerHTML = igInboxRows();
  } else if (data.igPerson !== undefined || 'igInboxBack' in data) {
    igScreenState.person = data.igPerson === undefined ? null : Number(data.igPerson);
    renderInstagram();
  } else if (data.igProfileTab) {
    const offset = instagram.querySelector('.ig-content-scroll').scrollTop;
    igScreenState.profileTab = data.igProfileTab;
    renderInstagram();
    instagram.querySelector('.ig-content-scroll').scrollTop = offset;
    instagram.querySelector(`[data-ig-profile-tab="${data.igProfileTab}"]`).focus({ preventScroll: true });
  } else if ('igProfileShare' in data) {
    const url = new URL(location.pathname, location.origin);
    url.searchParams.set('ig', 'profile');
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(url.href).then(() => igToast('Ссылка на профиль скопирована'), () => igToast('Не удалось скопировать ссылку'));
    else igToast('Копирование недоступно в браузере');
  } else if (data.igExtra) {
    const id = button.closest('[data-ig-item]')?.dataset.igItem;
    openIgExtra(data.igExtra, reelMedia[reelIndex(id)], button);
  } else if (data.igCommentLike) {
    const liked = igScreenState.likedComments;
    if (liked.has(data.igCommentLike)) liked.delete(data.igCommentLike);
    else liked.add(data.igCommentLike);
    updateIgDiscussion();
    instagram.querySelector(`[data-ig-comment-like="${data.igCommentLike}"]`).focus({ preventScroll: true });
  } else if (data.igCommentReply || data.igCommentEmoji) {
    const input = instagram.querySelector('[data-ig-comment-form] input');
    if (data.igCommentReply) {
      input.value = `@${data.igCommentReply} `;
    } else input.value += data.igCommentEmoji;
    input.focus();
  } else if (data.igOption) {
    const { reel } = ig.sheet;
    const origin = sheetReturnFocus;
    const option = data.igOption;
    if (option === 'loop') {
      openIgExtra('loop', reel, origin);
      return true;
    }
    closeIgShare(true);
    if (option === 'saved') showIgPage('saved');
    else if (option === 'profile-reels') { igScreenState.profileTab = 'reels'; showIgPage('profile'); }
    else if (option === 'play') reelView?.playCurrent();
    else if (option === 'sound') reelView?.toggleSound();
    else if (option === 'interest' || option === 'disinterest') {
      igScreenState.interest.set(reel.id, option === 'interest');
      igToast(option === 'interest' ? 'Отметили, что вам интересно' : 'Отметили, что вам не интересно');
    } else igToast({ why: 'Ролик из рекомендаций демо', report: 'Жалоба в демо не отправляется', remix: 'Ремикс доступен в Instagram', template: 'Шаблоны доступны в Instagram', edits: 'Edits — отдельное приложение' }[option]);
  } else return false;
  return true;
}

function handleIgScreenInput(event) {
  if (event.target.matches('[data-ig-explore]')) {
    igScreenState.search = event.target.value;
    instagram.querySelector('[data-ig-explore-grid]').innerHTML = igMediaGrid(igExploreItems(),true);
  } else if (event.target.matches('[data-ig-inbox-search]')) {
    igScreenState.inboxQuery = event.target.value;
    instagram.querySelector('[data-ig-inbox-rows]').innerHTML = igInboxRows();
  }
}

function handleIgScreenSubmit(event) {
  const form = event.target;
  const values = new FormData(form);
  if (form.matches('[data-ig-comment-form]')) {
    event.preventDefault();
    const text = values.get('comment').trim();
    if (!text) return;
    const key = ig.sheet.reel.id;
    const comments = igScreenState.comments.get(key) || [];
    comments.push({ id: `${key}-local-${comments.length}`, avatar: 'misha', name: igAccount.handle, time: 'только что', likes: 0, text });
    igScreenState.comments.set(key, comments);
    form.reset();
    updateIgDiscussion(true);
  } else if (form.matches('[data-ig-direct-form]')) {
    event.preventDefault();
    const text = values.get('message').trim();
    if (!text) return;
    const index = igScreenState.person;
    const messages = igScreenState.messages.get(index) || [];
    messages.push(text);
    igScreenState.messages.set(index, messages);
    renderInstagram();
    const log = instagram.querySelector('.ig-direct-log');
    log.scrollTop = log.scrollHeight;
    instagram.querySelector('[data-ig-direct-form] input')?.focus({ preventScroll: true });
  } else if (form.matches('[data-ig-profile-form]')) {
    event.preventDefault();
    const name = values.get('name').trim();
    if (!name) return;
    igAccount.name = name;
    igAccount.bio = values.get('bio').trim();
    closeIgShare();
    renderInstagram();
  }
}
