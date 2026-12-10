'use strict';

const phoneMessenger = document.querySelector('#messenger');
const launcher = document.querySelector('.telegram-launcher');
const photosLauncher = document.querySelector('.photos-launcher');

const folders = [
  ['all', 'Все'],
  ['personal', 'Personal'],
  ['groups', 'Группы'],
  ['study', 'ИТМО'],
  ['projects', 'work'],
  ['channels', 'Channels']
];

const savedThread = { id: 'saved', name: 'Избранное', folders: [], subtitle: 'личное хранилище', preview: 'Сохранённые сообщения' };
const threads = [
  savedThread,
  { id: 'sobrano', name: 'Собрано', subtitle: 'бот', pinned: true, folders: [] },
  { id: 'studio', name: 'Студия 18', avatar: '18', color: '#c4beec', pinned: true, folders: ['groups', 'projects'], subtitle: '6 участников', time: '12:48', sender: 'Ира', preview: 'Выложила свежие экраны, можно смотреть', unread: 2 },
  { id: 'julia', name: 'Юлия', avatar: 'Ю', avatarSrc: 'avatars/julia.jpeg', color: '#b67bd6', folders: ['personal'], time: '12:50', preview: 'Матвей Привет! Тебе, как моему любимому студенту скидываю список…', unread: 2 },
  { id: 'dasha', name: 'Даша Волкова', avatar: 'ДВ', photo: 'dasha', color: '#e7aa94', folders: ['personal'], time: '12:46', preview: 'Забронировала столик на пятницу. Встречаемся в семь?', unread: 1 },
  { id: 'city', name: 'Городские выходные', avatar: 'ГВ', color: '#e5c27c', folders: ['channels'], subtitle: 'канал', time: '12:42', preview: 'Пять выставок, на которые ещё можно успеть в декабре', unread: 18 },
  { id: 'seminar', name: 'Семинар по исследованиям', avatar: 'СР', color: '#a3c2a8', folders: ['groups', 'study'], subtitle: '24 участника', time: '12:37', sender: 'Маша', preview: 'Добавила в папку материалы к занятию', unread: 4, muted: true },
  { id: 'oleg', name: 'Олег Белов', avatar: 'ОБ', photo: 'oleg', color: '#9ab9d1', folders: ['personal'], time: '12:28', preview: 'Захвачу книгу, про которую говорил', sent: true },
  { id: 'minute', name: 'Дизайн на минуту', avatar: 'ДМ', color: '#c9de91', folders: ['channels', 'projects'], subtitle: 'канал', time: '12:17', preview: 'Как выстроить иерархию в документе', unread: 7 },
  { id: 'lena', name: 'Лена Морозова', avatar: 'ЛМ', photo: 'lena', color: '#e0b2ca', folders: ['personal'], time: '12:08', preview: 'Голосовое сообщение', media: 'voice' },
  { id: 'report', name: 'Практическая № 3', avatar: 'П3', color: '#d3a29b', folders: ['groups', 'study'], subtitle: '8 участников', time: '11:56', sender: 'Лена', preview: 'Требования к отчёту.pdf', media: 'file', unread: 3 },
  { id: 'workshop', name: 'Мастерская продукта', avatar: 'МП', color: '#a1cdcd', folders: ['groups', 'projects'], subtitle: '12 участников', time: '11:51', sender: 'Никита', preview: 'Отправлю черновик вечером', unread: 2 },
  { id: 'misha', name: 'Миша Орлов', avatar: 'МО', photo: 'misha', color: '#aab4df', folders: ['personal'], time: '11:44', preview: 'Скинул пару фотографий с прогулки', media: 'photo' },
  { id: 'film', name: 'Киноклуб по средам', avatar: 'КК', color: '#e5a682', folders: ['groups'], subtitle: '19 участников', time: '11:32', sender: 'Аня', preview: 'Как вам идея посмотреть короткий метр?', unread: 5, muted: true },
  { id: 'campus', name: 'Кампус сегодня', avatar: 'КС', color: '#a0bdea', folders: ['channels', 'study'], subtitle: 'канал', time: '10:56', preview: 'Открыли запись на встречу со студенческими командами', unread: 6 },
  { id: 'walk', name: 'Куда идём в субботу', avatar: 'ВС', color: '#d4c68e', folders: ['groups'], subtitle: '5 участников', time: '10:25', sender: 'Миша', preview: 'Давайте начнём с набережной' },
  { id: 'notes', name: 'Заметки о продуктах', avatar: 'ЗП', color: '#c0a3d8', folders: ['channels', 'projects'], subtitle: 'канал', time: '09:45', preview: 'Три вопроса для первого интервью с пользователем', unread: 9, muted: true },
  { id: 'anna', name: 'Аня Сергеева', avatar: 'АС', color: '#b7cca3', folders: ['personal'], time: '09:22', preview: 'Спасибо, увидимся!', sent: true },
  { id: 'durov', name: 'Павел Дуров', avatar: 'ПД', avatarSrc: 'avatars/durov.jpg', color: '#5897c8', folders: [], time: 'вчера', preview: demoVoiceSummary, media: 'voice', unread: 1, keepAtEnd: true }
];

const sections = [['calls', 'Звонки'], ['news', 'Новости'], ['chats', 'Чаты'], ['settings', 'Настройки']];
const model = { section: 'chats', folder: 'all', query: '', thread: null, started: false, editing: false, scroll: 0, calls: 'all', news: 'for-you', story: false, modal: null, profile: 'Александр', photo: 'oleg', emoji: '❤️', savedScroll: {} };
const botCopy = 'Поделись фото, видео, файлами, ссылками или голосовыми. Когда понадобится ответ, задай вопрос по тому, что прислал.';
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const paths = {
 search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 6 6"/>',
 compose: '<path d="M14 4H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-9M10 14 21 3m-2-2 4 4M9 15l4-1-3-3-1 4Z"/>',
 story: '<path d="M11 2a10 10 0 1 0 10 12M18 4l1 1m3 4v1M12 7v10M7 12h10"/>',
 calls: '<path fill="currentColor" stroke="none" d="M5 2c1-1 2-1 3 1l2 4c.5 1 0 2-1 3l-1 1c1 3 3 5 6 6l2-2c1-1 2-1 3 0l3 2c2 1 1 3 0 4-2 3-5 3-8 1C8 20 3 15 1 8 0 5 2 3 5 2Z"/>',
 news: '<path fill="currentColor" stroke="none" d="M6 2h15a2 2 0 0 1 2 2v17a2 2 0 0 1-2 2H5c2-1 2-2 2-4V5H4v15c0 3-4 3-4 0V8c0-1 1-2 2-2h2V4a2 2 0 0 1 2-2Z"/><path class="cutout" d="M10 7h9M10 11h9M10 15h3m4 0h2M10 19h9"/>',
 chats: '<path fill="currentColor" stroke="none" d="M10 1C4 1 0 5 0 10c0 3 1 5 4 7l-2 5 6-3h2c6 0 10-4 10-9S16 1 10 1Zm10 5c4 2 5 7 3 11l1 6-5-3-4-1c7-2 9-7 5-13Z"/>',
 settings: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6"/><path d="m9 7 3 5h6m-6 0-3 5M12 0v3M12 21v3M0 12h3m18 0h3M3.5 3.5l2 2m13 13 2 2m0-17-2 2m-13 13-2 2M7 .8l1 3m8 16 1 3M.8 7l3 1m16 8 3 1M17 .8l-1 3m-8 16-1 3M.8 17l3-1m16-8 3-1"/>',
 back: '<path d="m15 3-9 9 9 9"/>',
 forward: '<path d="m13 4 9 8-9 7v-5c-5 0-8 2-11 5 1-7 5-11 11-11Z"/>',
 reply: '<path d="m11 4-9 8 9 7v-5c5 0 8 2 11 5-1-7-5-11-11-11Z"/>',
 trash: '<path d="M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7"/>',
 select: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
 pin: '<path fill="currentColor" stroke="none" d="m16 1 7 7-5 3-2 6-4-1-9 8 5-11-3-4 7-2Z"/>',
 mute: '<path d="M4 10v5h4l4 4v-7m0-5V3L9 6M2 2l20 20"/>',
 check: '<path d="m2 12 5 5L21 3m-10 14L24 4"/>',
 plus: '<path d="M12 3v18M3 12h18"/>',
 info: '<circle cx="12" cy="12" r="10"/><path d="M12 10v8m-3 0h6M12 6h.01"/>',
 expand: '<path d="M15 3h6v6m0-6-7 7M3 15v6h6m-6 0 7-7"/>',
 archive: '<path fill="currentColor" stroke="none" d="M3 3h18v4H3zM4 9h16v13H4z"/><path stroke="var(--blue)" d="M10 12h4"/>',
 person: '<circle cx="12" cy="8" r="4"/><path d="M3 22v-3c0-7 18-7 18 0v3"/>',
 camera: '<path d="M3 7h4l2-3h6l2 3h4v15H3Z"/><circle cx="12" cy="14" r="4"/>',
 smile: '<circle cx="12" cy="12" r="10"/><path d="M7 15c3 4 7 4 10 0M8 8h.1M16 8h.1"/>',
 qr: '<rect x="2" y="2" width="7" height="7" rx="1"/><rect x="15" y="2" width="7" height="7" rx="1"/><rect x="2" y="15" width="7" height="7" rx="1"/><path d="M15 15h3v3h4v4h-7Zm7-3v.1"/>',
 bell: '<path d="M5 17h14l-2-4V8a5 5 0 0 0-10 0v5Zm5 4h4"/>',
 lock: '<rect x="4" y="10" width="16" height="12" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3"/>',
 folder: '<path d="M2 5h8l2 3h10v13H2Z"/>',
 bookmark: '<path fill="currentColor" stroke="none" d="M5 2h14v21l-7-5-7 5Z"/>',
 close: '<path d="m5 5 14 14M19 5 5 19"/>',
 wifi: '<path d="M2 8q10-8 20 0M5 12q7-6 14 0M9 16q3-3 6 0M12 20h.01"/>',
 video: '<rect x="2" y="5" width="13" height="14" rx="3"/><path d="m15 9 7-4v14l-7-4"/>',
 paperclip: '<path d="M16 7v10a4 4 0 0 1-8 0V6a3 3 0 0 1 6 0v10a1 1 0 0 1-2 0V7" transform="rotate(42 12 12)"/>',
 mic: '<rect x="8" y="2" width="8" height="13" rx="4"/><path d="M5 11v1a7 7 0 0 0 14 0v-1m-7 8v3"/>',
 stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
 sticker: '<path d="M20 14c-1 5-4 8-8 8a9 9 0 1 1 2-17c2 1 4 4 6 9zM14 5c-1 5 1 8 6 9"/>',
 download: '<path d="M12 4v15m-6-6 6 6 6-6"/>',
 tick: '<path d="m5 12 4 4 10-10"/>',
 play: '<path fill="currentColor" stroke="none" d="M8 4.5a1 1 0 0 0-1.5.86v13.28a1 1 0 0 0 1.5.86l11.5-6.64a1 1 0 0 0 0-1.72Z"/>',
 pause: '<path d="M9 5v14m6-14v14" stroke-width="3"/>',
 send: '<path d="m3 11 19-9-7 20-4-8-8-3Zm8 3L22 2"/>'
};
function icon(name, cls = '') { return '<svg class="icon '+cls+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name] || paths.info)+'</svg>'; }
function isInFolder(t,f) { return f === 'all' || t.folders.includes(f); }
function avatar(t) {
 if (t.id === 'saved') return `<span class="msg-avatar saved-avatar" aria-hidden="true">${icon('bookmark')}</span>`;
 if(t.id === 'sobrano') return '<span class="msg-avatar bot" aria-hidden="true"><i></i><i></i><i></i></span>';
 const src = t.avatarSrc || (t.photo ? `avatars/${t.photo}.webp` : null);
 const content = src ? `<img src="${src}" alt="">` : `<span>${t.avatar}</span>`;
 return `<span class="msg-avatar${t.folders.includes('groups') ? ' group-avatar' : ''}" style="--avatar:${t.color}" aria-hidden="true">${content}</span>`;
}
function chatRow(thread) {
 const latest = conversationPreview(thread.id);
 const original = thread.id === 'sobrano' ? (model.started ? 'Бот запущен' : 'Бот · личный архив') : thread.preview;
 const topic = !latest && thread.folders.includes('groups') && thread.sender
  ? '<span class="msg-topics"><span># Общий</span> Обсуждение</span>' : '';
 const media = latest ? latest.media : thread.media;
 const mediaMark = { voice: '♩ ', audio: '♩ ', 'demo-voice': '♩ ', video: '▶ ', file: '📄 ', pdf: '📄 ', guide: '📄 ', photo: '▧ ' }[media] || '';
 const sender = latest ? (latest.sent ? 'Вы' : null) : thread.sender;
 return `<button class="msg-row${thread.pinned ? ' pinned' : ''}${topic ? ' has-topic' : ''}" data-thread="${thread.id}">
  ${avatar(thread)}<span class="msg-row-body">
   <span class="msg-row-heading"><strong>${thread.name}</strong>${thread.muted ? icon('mute', 'tiny') : ''}
    <time>${(latest ? latest.sent : thread.sent) ? icon('check') : ''}${latest?.time || thread.time || ''}</time></span>
   ${topic}<span class="msg-preview">${sender ? `<b>${sender}: </b>` : ''}${mediaMark}${escapeHtml(latest?.text || original)}</span>
   <span class="msg-row-badge">${thread.unread ? `<span class="msg-unread${thread.muted ? ' muted' : ''}">${thread.unread}</span>` : thread.pinned ? icon('pin') : ''}</span>
  </span></button>`;
}
function chatRows(folder = model.folder) {
 const query = model.query.trim().toLocaleLowerCase('ru');
 const found = threads.filter(thread => (thread.id !== 'saved' || conversationPreview('saved')) && isInFolder(thread, folder) && thread.name.toLocaleLowerCase('ru').includes(query));
 found.sort((a, b) => {
  const fixedEnd = Number(Boolean(a.keepAtEnd)) - Number(Boolean(b.keepAtEnd));
  if (fixedEnd) return fixedEnd;
  const aLast = conversationHistory.get(a.id)?.at(-1)?.date || 0;
  const bLast = conversationHistory.get(b.id)?.at(-1)?.date || 0;
  return Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || bLast - aLast;
 });
 return found.map(chatRow).join('') || '<p class="msg-empty">Ничего не найдено</p>';
}
function folderTabs() {return folders.map(([id,label])=>{
 const count=['all','personal'].includes(id)?0:threads.reduce((n,t)=>n+(isInFolder(t,id)?t.unread||0:0),0);
 return '<button data-folder="'+id+'" aria-pressed="'+(model.folder===id)+'">'+label+(count?'<span>'+count+'</span>':'')+'</button>';
 }).join('');}
function search(label='Поиск чатов') {return '<label class="msg-search">'+icon('search')+'<input type="search" aria-label="'+label+'" placeholder="Поиск" value="'+escapeHtml(model.query)+'"></label>';}
function glassButton(name,label,attr='',cls='') {return '<button class="glass icon-button '+cls+'" aria-label="'+label+'" '+attr+'>'+icon(name)+'</button>';}
function storyStack() {return '<button class="msg-story-stack" data-action="stories" aria-label="Показать истории"><span>ДВ</span><img src="avatars/oleg.webp" alt=""><img src="avatars/lena.webp" alt=""></button>';}
function listPage() {
 return '<section class="msg-view"><div class="msg-scroll" id="msg-list"><header class="msg-top"><button class="glass edit-button" data-action="edit">'+(model.editing?'Готово':'Изм.')+'</button><div class="msg-title">'+storyStack()+'<h2 tabindex="-1">Чаты</h2><span class="title-heart">♥</span></div>'+glassButton('story','Добавить историю','data-action="stories"')+glassButton('compose','Новый чат','data-section="contacts"','blue')+'</header><div class="msg-search-wrap">'+search()+'</div><div class="msg-folders glass" aria-label="Папки чатов">'+folderTabs()+'</div>'+(model.editing?'<div class="msg-edit-actions"><button data-action="read">Прочитать всё</button></div>':'')+'<div class="msg-pages"><div class="msg-page">'+chatRows()+'</div></div></div></section>';
}
const calls=[['oleg','Входящий (4 мин.)','11:20'],['dasha','Пропущенный','10:14'],['misha','Исходящий (2 мин.)','вчера'],['lena','Входящий, Исходящий','вт'],['oleg','Исходящий (39 сек.)','пн'],['dasha','Входящий','сб'],['misha','Пропущенный','25/11'],['lena','Входящий (1 мин.)','24/11'],['oleg','Исходящий','22/11'],['dasha','Исходящий, Входящий','21/11'],['lena','Пропущенный','20/11']];
function segmented(items,active,attr) {return '<div class="msg-segment glass">'+items.map(([id,label])=>'<button '+attr+'="'+id+'" aria-pressed="'+(active===id)+'">'+label+'</button>').join('')+'</div>';}
function callsPage() {
 return '<section class="msg-view"><div class="msg-scroll"><header class="msg-top"><button class="glass edit-button" data-action="call-edit">Изм.</button>'+segmented([['all','Все'],['missed','Пропущ.']],model.calls,'data-calls')+glassButton('calls','Новый звонок','data-section="contacts"')+'</header><button class="msg-new-call" data-section="contacts">'+icon('calls')+'<span>Новый звонок</span></button><h2 class="msg-label" tabindex="-1">НЕДАВНИЕ ЗВОНКИ</h2>'+calls.filter(c=>model.calls==='all'||c[1]==='Пропущенный').map(([id,desc,time])=>{
 const t=threads.find(t=>t.id===id);const missed=desc==='Пропущенный';
 return '<button class="msg-call '+(missed?'missed':'')+'" data-thread="'+id+'"><span class="call-direction">'+(missed?'':icon('calls'))+'</span>'+avatar(t)+'<span class="call-copy"><strong>'+t.name+'</strong><small>'+desc+'</small></span><time>'+time+'</time>'+icon('info','call-info')+'</button>';
 }).join('')+'</div></section>';
}
const articles=[
 {id:'city',age:'2ч',text:'Пять выставок, на которые ещё можно успеть в декабре. Собрали интересные места для выходных.',image:'bot-cover.jpg'},
 {id:'minute',age:'3ч',text:'Как выстроить иерархию в документе: крупный заголовок, ясная структура и немного воздуха.',image:'avatars/lena.webp'},
 {id:'campus',age:'5ч',text:'Открыли запись на встречу со студенческими командами. Приходите знакомиться и делиться идеями.'},
 {id:'notes',age:'8ч',text:'Три вопроса для первого интервью с пользователем. Начните с реальных ситуаций и слушайте внимательно.',image:'bot-cover.jpg'},
 {id:'city',age:'1д',text:'Маршрут вдоль набережной: уютные кофейни, тихие дворы и красивые виды.',image:'avatars/misha.webp'},
 {id:'minute',age:'1д',text:'Детали, которые делают интерфейс удобнее: понятные подписи и предсказуемые переходы.'},
 {id:'campus',age:'2д',text:'Вечер открытых мастерских. Покажем проекты и обсудим новые идеи.'}
];
function newsRows() {
 const rows=model.news==='added'?[...articles].reverse():articles;
 return rows.filter(a=>(a.text+threads.find(t=>t.id===a.id).name).toLowerCase().includes(model.query.toLowerCase())).map((a,i)=>{
 const t=threads.find(t=>t.id===a.id);
 return '<button class="msg-article" data-article="'+articles.indexOf(a)+'">'+(a.image?'<img class="article-image" src="'+a.image+'" alt="">':'')+'<span class="article-title">'+avatar(t)+'<strong>'+t.name+'</strong><time>'+a.age+'</time></span><span class="article-text">'+a.text+'</span></button>'+(i===1&&model.news==='for-you'?'<div class="msg-interests"><strong>📰 Чем Вы интересуетесь?</strong><div>'+['🤖 AI','💎 Crypto','🎨 Design','🎮 Games','⚽ Sport','❤️ Health','🧠 Psychology','✨ Inspiration'].map(x=>'<button data-interest="'+x+'">'+x+'</button>').join('')+'</div></div>':'');
 }).join('')||'<p class="msg-empty">Ничего не найдено</p>';
}
function newsPage() {return '<section class="msg-view"><div class="msg-scroll"><header class="msg-top news-top">'+segmented([['for-you','Для Вас'],['added','Добавленные']],model.news,'data-news')+glassButton('expand','Крупный вид новостей','data-action="expand-news"')+'</header><div class="msg-search-wrap">'+search('Поиск новостей')+'</div><h2 class="msg-sr" tabindex="-1">Новости</h2><div class="msg-articles">'+newsRows()+'</div></div></section>';}
function settingsPage() {
 const row=(name,label,action,color)=>'<button data-modal="'+action+'"><span class="settings-icon" style="background:'+color+'">'+icon(name)+'</span><span>'+label+'</span><span class="chevron">›</span></button>';
 return '<section class="msg-view"><div class="msg-scroll settings-scroll"><header class="msg-top">'+glassButton('qr','Мой профиль','data-modal="profile"')+'<span class="spacer"></span>'+glassButton('search','Поиск настроек','data-modal="settings-search"')+'<button class="glass edit-button" data-modal="edit-profile">Изм.</button></header><div class="msg-profile"><img src="avatars/'+model.photo+'.webp" alt="Фото профиля"><h2 tabindex="-1">'+escapeHtml(model.profile)+' <span>'+model.emoji+'</span></h2><p>@alex_demo</p></div><div class="settings-card profile-options"><button data-modal="emoji">'+icon('smile')+'Сменить эмодзи-статус</button><button data-modal="color">'+icon('person')+'Изменить цвет профиля</button><button data-modal="photo">'+icon('camera')+'Изменить фотографию</button></div><div class="settings-card">'+row('person','Мой профиль','profile','#ed6657')+'</div><div class="settings-card">'+row('bookmark','Избранное','saved','#429ced')+row('calls','Недавние звонки','calls','#39c85b')+'</div><div class="settings-card">'+row('bell','Уведомления и звуки','notifications','#f34a51')+row('lock','Конфиденциальность','privacy','#4089e8')+row('folder','Папки с чатами','folders','#5486ef')+row('settings','Оформление','appearance','#5274dc')+'</div><div class="settings-card"><button data-action="home">На рабочий стол</button></div><a class="msg-credits" href="credits.html" target="_blank" rel="noopener">Источники</a></div></section>';
}
function contactsPage() {return '<section class="msg-view"><div class="msg-scroll"><header class="msg-top">'+glassButton('back','Назад','data-section="chats"')+'<h2 tabindex="-1">Контакты</h2><span class="spacer"></span></header>'+threads.filter(t=>t.folders.includes('personal')).map(chatRow).join('')+'</div></section>';}
function bottomMenu() {const unread=threads.reduce((n,t)=>n+(t.unread||0),0);return '<nav class="msg-nav glass" aria-label="Разделы мессенджера">'+sections.map(([id,label])=>'<button data-section="'+id+'" '+(model.section===id?'aria-current="page"':'')+'>'+icon(id)+(id==='chats'&&unread?'<span class="msg-nav-count">'+unread+'</span>':'')+'<span>'+label+'</span></button>').join('')+'</nav>';}
function threadPage() {
 const thread = model.thread;
 const unread = threads.reduce((total, item) => total + (item.unread || 0), 0);
 const header = `<header class="msg-top msg-thread-header">
  <button type="button" class="glass msg-thread-back" data-action="list" aria-label="Вернуться к чатам">${icon('back')}${unread ? `<span>${unread}</span>` : ''}</button>
  <div class="msg-thread-title glass"><h2 tabindex="-1">${thread.name}</h2><p>${thread.subtitle || 'был(а) недавно'}</p></div>
  ${avatar(thread)}
 </header>`;
 const showIntro = thread.id === 'sobrano' && !model.started;
 const intro = `<div class="msg-intro"><article class="msg-intro-card"><img class="msg-cover" src="sobrano-intro.jpg" alt="" width="900" height="600">
  <div class="msg-intro-copy"><h3>Твои материалы в одном чате</h3><p>${botCopy}</p>${pendingBotMessages.length ? '<p class="bot-pending" role="status">Нажми «Старт», чтобы бот принял пересланные материалы.</p>' : ''}</div></article></div>
  <button type="button" class="msg-start" data-action="start">Старт</button>`;
 return `<section class="msg-view msg-chat${showIntro ? ' bot-intro' : ''}">${header}${showIntro ? intro : conversationMarkup(thread)}</section>`;
}
function statusBar() {return '<div class="msg-status"><span>9:41</span><div class="dynamic-island"></div><span class="status-right"><i class="signal"><b></b><b></b><b></b><b></b></i>'+icon('wifi')+'<i class="battery">94</i></span></div>';}
function render(focusThread) {
 closeConversation();
 const page={chats:listPage,calls:callsPage,news:newsPage,settings:settingsPage,contacts:contactsPage}[model.section];
 phoneMessenger.innerHTML=statusBar()+(model.thread?threadPage():page()+bottomMenu());
 if (phoneMessenger.querySelector('.msg-composer')) activeConversation = mountConversation(model.thread);
 const scroller=phoneMessenger.querySelector('.msg-scroll');
 if(scroller){scroller.scrollTop=model.savedScroll[model.section+':'+model.folder]||0;scroller.addEventListener('scroll',()=>{phoneMessenger.classList.toggle('scrolled',scroller.scrollTop>10);model.savedScroll[model.section+':'+model.folder]=scroller.scrollTop;},{passive:true});phoneMessenger.classList.toggle('scrolled',scroller.scrollTop>10);}
 const selected=phoneMessenger.querySelector('[data-folder][aria-pressed="true"]');if(selected)revealFolder(selected);
 const focus=focusThread?phoneMessenger.querySelector('[data-thread="'+focusThread+'"]'):phoneMessenger.querySelector('h2');focus?.focus({preventScroll:true});
}
function revealFolder(button) {const rail=button.parentElement;rail.scrollLeft=Math.max(0,button.offsetLeft-(rail.clientWidth-button.offsetWidth)/2);}
function goHome(){leavePhoneApp();}
function showList(){const id=model.thread?.id;model.thread=null;render(id);}
function openMessengerThread(id) {
 const thread = threads.find(item=>item.id===id);
 if(!thread)return;
 showPhoneApp('messenger');
 Object.assign(model,{section:'chats',folder:'all',query:'',thread});
 render();
}
function switchFolder(folder,direction=0){
 if(folder===model.folder)return;
 const pages=phoneMessenger.querySelector('.msg-pages');pages.querySelectorAll('.outgoing,.gesture-preview').forEach(e=>e.remove());const old=pages.querySelector('.msg-page');
 model.folder=folder;
 const next=document.createElement('div');next.className='msg-page';next.innerHTML=chatRows();
 pages.append(next);const sign=direction||1;
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){old.animate([{transform:'translateX(0)'},{transform:'translateX('+(-sign*100)+'%)'}],{duration:280,easing:'cubic-bezier(.22,.7,.25,1)'});next.animate([{transform:'translateX('+(sign*100)+'%)'},{transform:'translateX(0)'}],{duration:280,easing:'cubic-bezier(.22,.7,.25,1)'});}
 old.classList.add('outgoing');old.inert=true;old.setAttribute('aria-hidden','true');setTimeout(()=>old.remove(),290);
 phoneMessenger.querySelectorAll('[data-folder]').forEach(t=>t.setAttribute('aria-pressed',String(t.dataset.folder===folder)));revealFolder(phoneMessenger.querySelector('[data-folder="'+folder+'"]'));
 const list=phoneMessenger.querySelector('#msg-list');list.scrollTop=Math.min(list.scrollTop,phoneMessenger.querySelector('.msg-search-wrap').offsetHeight);
}
function openModal(title,body){phoneMessenger.querySelector('.msg-modal')?.remove();const el=document.createElement('div');el.className='msg-modal';el.innerHTML='<section class="msg-sheet" role="dialog" aria-modal="true" aria-label="'+title+'"><header><h2>'+title+'</h2>'+glassButton('close','Закрыть','data-action="close-modal"')+'</header>'+body+'</section>';phoneMessenger.append(el);el.querySelector('button,input')?.focus();}
function settingsModal(id){
 if (id === 'saved') { model.thread = savedThread; render(); return; }
 if(id==='calls'){model.section='calls';render();return;}
 const content={
 profile:['Мой профиль','<div class="sheet-profile"><img src="avatars/'+model.photo+'.webp" alt=""><strong>'+escapeHtml(model.profile)+' '+model.emoji+'</strong><p>@alex_demo</p></div>'],
 'edit-profile':['Изменить профиль','<label class="sheet-field">Имя<input id="profile-name" value="'+escapeHtml(model.profile)+'" maxlength="30"></label><button class="sheet-primary" data-action="save-profile">Готово</button>'],
 emoji:['Эмодзи-статус','<div class="emoji-grid">'+['❤️','✨','🌷','👨‍💻','🌙','🎧','☕','🏖️'].map(e=>'<button data-emoji="'+e+'">'+e+'</button>').join('')+'</div>'],
 color:['Цвет профиля','<div class="color-grid">'+['#5085ef','#9c70db','#e86b65','#58b386','#e7ac46'].map(c=>'<button style="background:'+c+'" aria-label="Цвет '+c+'" data-color="'+c+'"></button>').join('')+'</div>'],
 photo:['Фотография профиля','<div class="photo-grid">'+['oleg','misha','lena','dasha'].map(p=>'<button data-photo="'+p+'"><img src="avatars/'+p+'.webp" alt="Выбрать фотографию '+p+'"></button>').join('')+'</div>'],
 folders:['Папки с чатами','<div class="sheet-list">'+folders.map(([id,label])=>'<button data-settings-folder="'+id+'">'+icon('folder')+label+'<span>›</span></button>').join('')+'</div>'],
 notifications:['Уведомления и звуки','<label class="sheet-toggle">Уведомления<input type="checkbox" checked></label><label class="sheet-toggle">Звук сообщений<input type="checkbox" checked></label>'],
 privacy:['Конфиденциальность','<div class="sheet-description">Номер телефона <span>Никто</span><hr>Последняя активность <span>Мои контакты</span></div>'],
 appearance:['Оформление','<p class="sheet-description">Ночная тема</p><div class="color-grid">'+['#5085ef','#9c70db','#58b386'].map(c=>'<button style="background:'+c+'" aria-label="Акцент '+c+'" data-color="'+c+'"></button>').join('')+'</div>'],
 'settings-search':['Настройки','<div class="sheet-list">'+[['notifications','Уведомления и звуки'],['privacy','Конфиденциальность'],['folders','Папки с чатами'],['appearance','Оформление']].map(([id,label])=>'<button data-modal="'+id+'">'+label+'<span>›</span></button>').join('')+'</div>']
 };if(content[id])openModal(...content[id]);
}
launcher.addEventListener('click',()=>{showPhoneApp('messenger');if(!phoneMessenger.firstElementChild)render();else phoneMessenger.focus({preventScroll:true});});
phoneMessenger.addEventListener('phone-suspend',()=>{phoneMessenger.querySelectorAll('audio,video').forEach(player=>{
 player.dispatchEvent(new Event('voice-stop'));
 player.pause();
});});
phoneMessenger.addEventListener('phone-resume',()=>{refreshConversationView(new Set(threads.map(thread=>thread.id)));});
phoneMessenger.addEventListener('click',event=>{
 const button=event.target.closest('button');if(!button)return;if(Date.now()<suppressClickUntil){event.preventDefault();return;}const d=button.dataset;
 if(d.section){model.section=d.section;model.thread=null;model.query='';model.editing=false;render();}
 if(d.thread){model.thread=threads.find(t=>t.id===d.thread);model.thread.unread=0;render();}
 if(d.folder)switchFolder(d.folder,Math.sign(folders.findIndex(f=>f[0]===d.folder)-folders.findIndex(f=>f[0]===model.folder)));
 if(d.calls){model.calls=d.calls;model.savedScroll={};render();}
 if(d.news){model.news=d.news;model.savedScroll={};render();}
 if(d.modal)settingsModal(d.modal);
 if(d.article!==undefined){const a=articles[+d.article];openModal(threads.find(t=>t.id===a.id).name,(a.image?'<img class="sheet-article-image" src="'+a.image+'" alt="">':'')+'<p class="sheet-description">'+a.text+'</p>');}
 if(d.interest)button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true'));
 if(d.emoji){model.emoji=d.emoji;render();}
 if(d.color){phoneMessenger.style.setProperty('--blue',d.color);phoneMessenger.querySelector('.msg-modal')?.remove();}
 if(d.photo){model.photo=d.photo;render();}
 if(d.settingsFolder){model.section='chats';model.folder=d.settingsFolder;model.query='';render();}
 if(d.action==='list')showList();
 if(d.action==='edit'){model.editing=!model.editing;render();}
 if(d.action==='read'){threads.forEach(t=>t.unread=0);model.editing=false;render();}
 if(d.action==='start' && model.thread?.id==='sobrano' && !model.started){
  model.started=true;
  enqueueBotReplies([{ text: 'Привет! Я «Собрано».', welcome: true, delay: 1500 }]);
  render();
  deliverConversationMessages(pendingBotMessages.splice(0));
 }
 if(d.action==='close-modal')phoneMessenger.querySelector('.msg-modal')?.remove();
 if(d.action==='save-profile'){model.profile=phoneMessenger.querySelector('#profile-name').value.trim()||'Александр';render();}
 if(d.action==='expand-news'){phoneMessenger.classList.toggle('news-expanded');button.setAttribute('aria-pressed',String(phoneMessenger.classList.contains('news-expanded')));}
 if(d.action==='call-edit')openModal('Недавние звонки','<p class="sheet-description">Очистить историю звонков в прототипе?</p><button class="sheet-primary" data-action="clear-calls">Очистить</button>');
 if(d.action==='clear-calls'){calls.length=0;render();}
 if(d.action==='stories')openModal('Истории','<div class="story-choices">'+threads.filter(t=>t.photo).map(t=>'<button data-story="'+t.id+'">'+avatar(t)+'<span>'+t.name.split(' ')[0]+'</span></button>').join('')+'</div>');
 if(d.story){const t=threads.find(t=>t.id===d.story);openModal(t.name,'<div class="story-preview"><img src="avatars/'+t.photo+'.webp" alt="История '+t.name+'"><span>Хорошего дня ✨</span></div>');}
});
phoneMessenger.addEventListener('input',event=>{if(event.target.type!=='search')return;model.query=event.target.value;const page=phoneMessenger.querySelector('.msg-page:not(.outgoing)');if(page)page.innerHTML=chatRows();const articles=phoneMessenger.querySelector('.msg-articles');if(articles)articles.innerHTML=newsRows();});
let gesture=null;let suppressClickUntil=0;
phoneMessenger.addEventListener('pointerdown',event=>{
 if(model.thread||model.section!=='chats'||!event.target.closest('.msg-pages'))return;
 gesture={x:event.clientX,y:event.clientY,id:event.pointerId,locked:false};
});
phoneMessenger.addEventListener('pointermove',event=>{
 if(!gesture)return;const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
 if(!gesture.locked&&Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){gesture=null;return;}
 if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.3){
  gesture.locked=true;phoneMessenger.setPointerCapture(event.pointerId);
  const pages=phoneMessenger.querySelector('.msg-pages');const page=pages.querySelector('.msg-page:not(.outgoing)');
  const next=folders[folders.findIndex(f=>f[0]===model.folder)+(dx<0?1:-1)];
  if(next){
   if(gesture.next!==next[0]){pages.querySelector('.gesture-preview')?.remove();const preview=document.createElement('div');preview.className='gesture-preview';preview.inert=true;preview.setAttribute('aria-hidden','true');preview.innerHTML=chatRows(next[0]);pages.append(preview);gesture.next=next[0];}
   page.style.transform='translateX('+dx+'px)';pages.querySelector('.gesture-preview').style.transform='translateX('+((dx<0?1:-1)*pages.clientWidth+dx)+'px)';
  }else if(page)page.style.transform='translateX('+dx*.2+'px)';
 }
});
function endGesture(event){if(!gesture)return;const dx=event.clientX-gesture.x;const was=gesture.locked;if(was)suppressClickUntil=Date.now()+350;gesture=null;phoneMessenger.querySelector('.gesture-preview')?.remove();const page=phoneMessenger.querySelector('.msg-page:not(.outgoing)');if(page)page.style.transform='';if(was&&Math.abs(dx)>35){const index=folders.findIndex(f=>f[0]===model.folder);const next=folders[index+(dx<0?1:-1)];if(next)switchFolder(next[0],dx<0?1:-1);}}
phoneMessenger.addEventListener('pointerup',endGesture);
phoneMessenger.addEventListener('pointercancel',()=>{gesture=null;phoneMessenger.querySelector('.gesture-preview')?.remove();const page=phoneMessenger.querySelector('.msg-page:not(.outgoing)');if(page)page.style.transform='';});
document.addEventListener('keydown',event=>{if(phoneMessenger.hidden)return;if(event.key==='Escape'){if(phoneMessenger.querySelector('.msg-modal'))phoneMessenger.querySelector('.msg-modal').remove();else if(model.thread)showList();else if(model.section!=='chats'){model.section='chats';render();}else goHome();}if(['ArrowLeft','ArrowRight'].includes(event.key)&&event.target.matches('[data-folder]')){const i=folders.findIndex(f=>f[0]===model.folder)+(event.key==='ArrowRight'?1:-1);if(folders[i]){switchFolder(folders[i][0],event.key==='ArrowRight'?1:-1);phoneMessenger.querySelector('[data-folder="'+folders[i][0]+'"]').focus();}}});
window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
