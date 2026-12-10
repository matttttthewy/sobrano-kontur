'use strict';

const videoCue = demoVoice.cue;
const demoVoiceReceipt = `Получил голосовое сообщение. Длительность — ${demoVoiceLength}.`;
const demoGuideHashes = new Map([
  [32013, '714a8576348fdc183d166759c5bdb3d60e00c84be97001b9715783da25e5214e'],
  [34671, 'b6babaf5457816d469ebc0a467c24b2b3374deef49d48a925a3cc3d6761fd09f']
]);
const reelNotes = {
  'video-ideas': { start: 8, end: 16, note: 'Пример того, как показать действие через смену планов и детали.' },
  'night-out': { start: 0, end: 5, note: 'Визуальный референс: настроение живой сцены, движение камеры и свет.' },
  'claude-youtube': { start: 15, end: 23, note: 'Автор показывает, как из видео собрать инструкцию для агента. Начни с одного референса и выпиши приёмы, которые можно повторить.' },
  'no-gossip': { start: 0, end: 5, note: 'Визуальный референс: короткая фраза на экране задаёт контекст до действия.' },
  'claude-code': { start: 6, end: 14, note: 'Автор показывает пример со страницей и видео в HyperFrames. Этот фрагмент пригодится, если хочешь собрать ролик из кадров и титров.' },
  'dinner-moment': { start: 1, end: 6, note: 'Визуальный референс: один живой жест удерживает внимание без сложного монтажа.' }
};
const botReplies = [];
let botTimer;
let botReplyDue = 0;
const closingPhoto = { type: 'photo', src: 'files/kontur.webp', name: 'Я ♥ Контур.webp', alt: 'Логотип «Я ♥ Контур»', width: 900, height: 300 };
const botWait = 6000;

function demoMessageId() {
  return typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

async function matchesDemoGuide(file) {
  const expected = demoGuideHashes.get(file.size);
  if (!expected || !crypto.subtle) return false;
  const bytes = await file.arrayBuffer();
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('') === expected;
}

function botMaterials() {
  return (conversationHistory.get('sobrano') || []).filter(message => message.author !== 'bot');
}

function botSources() {
  const materials = botMaterials();
  const urls = materials.flatMap(message => messageLinks(message.text).map(({ url }) => url.href));
  const links = new Set(urls.filter(url => !reelForUrl(url)));
  return {
    reel: urls.map(reelForUrl).filter(Boolean).at(-1)?.id,
    pdf: materials.some(message => message.media?.type === 'guide' || message.media?.demoGuide),
    voice: materials.some(message => message.media?.type === 'demo-voice'),
    photo: materials.findLast(message => message.media?.type === 'photo' && message.id)?.id,
    files: materials.filter(({ media }) => media?.name && !media.demoGuide && ['file', 'pdf', 'audio', 'video'].includes(media.type))
      .slice(-5).map(message => message.id),
    links: [...links].slice(-4)
  };
}

function botReply(text, extras) {
  return { id: demoMessageId(), threadId: 'sobrano', author: 'bot', text, date: Date.now(), ...extras };
}

function thankYouReplies() {
  const count = botMaterials().reduce((total, item) => total + Number(Boolean(item.media)) + messageLinks(item.text).length, 0);
  const forms = { one: 'материал', few: 'материала', many: 'материалов' };
  const noun = forms[new Intl.PluralRules('ru').select(count)];
  const current = count
    ? `Сейчас здесь ${count === 4 ? 'всего четыре' : count} ${noun}.`
    : 'Даже четыре материала удобно держать рядом.';
  return [
    { text: `Не за что, обращайся! ${current} Представь, сколько полезной информации ты сохраняешь за неделю и как её можно эффективно использовать!` },
    { text: 'Матвей, а вы с командой уже рассказали, как будет выглядеть финальный продукт? Если ещё нет, пора этим заняться.' },
    { text: 'Передавай коллегам из Контура привет. Они крутые!', media: closingPhoto }
  ];
}

function enqueueBotReplies(replies) {
  botReplies.push(...replies);
  startNextBotReply();
}

function startNextBotReply() {
  if (botTimer || !botReplies.length) return;
  const { delay, ...reply } = botReplies[0];
  const wait = delay ?? Math.min(1900, 1000 + reply.text.length * 6);
  botReplyDue = Date.now() + wait;
  botTimer = setTimeout(() => {
    botTimer = undefined;
    botReplies.shift();
    startNextBotReply();
    deliverConversationMessages([botReply(reply.text, reply)]);
  }, wait);
}

function snapshotBotReplies() {
  return botReplies.map((reply, index) => index ? reply : { ...reply, delay: Math.max(0, botReplyDue - Date.now()) });
}

function restoreBotReplies(replies) {
  clearTimeout(botTimer);
  botTimer = undefined;
  botReplies.length = 0;
  enqueueBotReplies(replies);
}

function queueBotResponse(message) {
  const media = message.media;
  const links = new Map(messageLinks(message.text).map(({ url }) => [url.href, url]));
  const saved = [...links.values()].map(url => {
    const reel = reelForUrl(url.href);
    return reel
      ? `Получил ссылку на Reels «${reel.caption.replace(/[.!?…]+$/, '')}».`
      : `Получил ссылку с сайта ${url.hostname}.`;
  });
  const fileLabel = { photo: 'фотографию', video: 'видео', audio: 'аудиофайл', pdf: 'PDF-файл', guide: 'PDF-файл', file: 'файл' }[media?.type];
  if (fileLabel) {
    const name = media.name || (media.type === 'guide' ? GUIDE_NAME : '');
    saved.push(`Получил ${fileLabel}${name ? ` «${name}»` : ''}.`);
  }
  if (media?.type === 'demo-voice') saved.push(demoVoiceReceipt);
  if (media?.type === 'voice') saved.push('Получил голосовое сообщение.');
  const text = (message.text || '').replace(chatLinkPattern, '').trim();
  const replies = saved.length ? [{ text: saved.join('\n\n') }] : [];
  if (/[?？]/u.test(text)) {
    replies.push({ text: 'Как собрать короткое видео с ИИ-агентом', answer: botSources(), delay: botWait });
  } else if (text && !saved.length) {
    if (/^(?:(?:большое|огромное)\s+)?спасибо(?:[^\p{L}]|$)/iu.test(text)) {
      replies.push(...thankYouReplies().map(reply => ({ ...reply, farewell: true })));
    } else {
      replies.push({ text: 'Сообщение получил. Когда будешь готов, задай вопрос по материалам.' });
    }
  }
  enqueueBotReplies(replies);
}

function showBotWelcome(time) {
  const formats = [
    ['camera', 'Фотографии', 'Прикрепи или поделись из «Фото»'],
    ['video', 'Видео', 'Прикрепи ролик с устройства'],
    ['mic', 'Аудио и голосовые сообщения', 'Прикрепи, перешли или запиши здесь'],
    ['archive', 'Файлы любых форматов', `PDF, документы, таблицы и архивы до ${BOT_FILE_LIMIT_MB} МБ`],
    ['link', 'Ссылки', 'Посты в соцсетях, Reels и веб-страницы']
  ];
  return `<article class="msg-bubble bot-welcome" aria-label="Приветствие Собрано">
    <h3>Привет! Я «Собрано».</h3>
    <p>Я собираю материалы по твоей теме в одном чате и помогаю найти в них ответ. Так не нужно снова искать нужный пост, файл или запись.</p>
    <ul>${formats.map(([glyph, label, description]) => `<li><span class="bot-welcome-icon">${glyph === 'link' ? igIcon('link') : icon(glyph)}</span><div><strong>${label}</strong><small>${description}</small></div></li>`).join('')}</ul>
    <p>Присылай нужную информацию. Я подтвержу получение каждого материала. Потом задавай вопросы по тому, что прислал.</p>
    ${messageTime(time)}
  </article>`;
}

function showBotAnswer(sources, time, mediaUrl) {
  const reel = reelMedia[reelIndex(sources.reel)];
  const reelNote = reel && reelNotes[reel.id];
  const messages = conversationHistory.get('sobrano') || [];
  const photo = messages.find(message => message.id === sources.photo)?.media;
  const photoUrl = photo?.type === 'photo' ? (photo.src || mediaUrl(photo.blob)) : null;
  const videoTools = photo?.videoTools;
  const sourceCard = (glyph, tag, title, description, attrs, tagName = 'button') =>
    `<${tagName} ${attrs} class="bot-source"><span class="bot-source-icon">${glyph}</span><span class="bot-source-copy"><small>${tag}</small><strong>${title}</strong><span>${description}</span></span><i aria-hidden="true">›</i></${tagName}>`;
  const files = sources.files.map(id => messages.find(message => message.id === id)?.media).filter(Boolean);
  const cards = [
    reelNote ? sourceCard(igIcon('reels'), `REELS · ${voiceTime(reelNote.start)}–${voiceTime(reelNote.end)}`, escapeHtml(reel.caption), reelNote.note,
      `href="${escapeHtml(reelLink(reel, reelNote.start))}" data-chat-reel="${reel.id}" data-reel-start="${reelNote.start}"`, 'a') : '',
    sources.voice ? sourceCard(icon('mic'), `ГОЛОСОВОЕ · ${voiceTime(videoCue.start)}–${voiceTime(videoCue.end)}`, 'Павел Дуров', 'Как описать движение камеры и героя.', 'type="button" data-bot-voice aria-expanded="false"') : '',
    sources.voice ? `<div class="bot-voice-extra" hidden>${demoVoicePlayer(videoCue)}</div>` : '',
    sources.pdf ? sourceCard(icon('archive'), 'PDF · стр. 1 · пункты 1–2', 'Лайфхаки по ИИ для видео', 'Список кадров и работа от первого изображения.', 'type="button" data-bot-guide') : '',
    photoUrl ? sourceCard(`<img src="${photoUrl}" alt="">`, 'ФОТО', escapeHtml(photo.name?.replace(/\.[^.]+$/, '') || 'Присланная фотография'),
      videoTools ? 'Runway: как оживить готовый кадр.' : 'Открыть присланную фотографию.', `href="${photoUrl}" data-bot-photo${videoTools ? ' data-photo-excerpt' : ''}`, 'a') : '',
    ...files.map(media => {
      const name = escapeHtml(media.name);
      return sourceCard(icon(({ audio: 'mic', video: 'video' })[media.type] || 'archive'),
        ({ pdf: 'PDF', audio: 'АУДИО', video: 'ВИДЕО' })[media.type] || 'ФАЙЛ', name, 'Скачать присланный файл.',
        `href="${mediaUrl(media.blob)}" download="${name}"`, 'a');
    }),
    ...sources.links.map(url => sourceCard(igIcon('link'), 'ССЫЛКА', escapeHtml(new URL(url).hostname), 'Открыть присланную страницу.',
      `href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer"`, 'a'))
  ].filter(Boolean);
  return `<article class="msg-bubble bot-answer" aria-label="Ответ Собрано">
    <header class="bot-answer-head"><span>Собрано</span><h3>Как собрать короткое видео с ИИ-агентом</h3></header>
    ${cards.length ? `<section class="bot-answer-sources" aria-label="Материалы">
      <h4>Твои материалы</h4>${cards.join('')}
    </section>` : ''}
    <section class="bot-answer-steps" aria-label="План создания видео">
      <p>Поручи агенту подготовить <strong>черновик вертикального ролика на 30 секунд</strong>. Начни с трёх кадров и утверди их до генерации.</p>
      <ol>
        <li><strong>Собери раскадровку.</strong> 0–3 с — вопрос или заметное действие. 3–23 с — один пример в работе. 23–30 с — результат и следующий шаг для зрителя. ${sources.pdf ? 'По PDF выпиши' : 'Выпиши'} для каждого плана действие, крупность и звук.</li>
        <li><strong>Дай агенту референсы.</strong> ${reelNote ? 'Выбери один приём из присланного Reels.' : 'Выбери один приём из примера или опиши желаемый кадр своими словами.'} ${photoUrl && !videoTools ? 'Приложи фото как образец света и композиции.' : 'Укажи, в каком кадре использовать этот приём.'} Попроси сохранить один и тот же свет и детали между соседними планами.</li>
        <li><strong>Оживи один удачный кадр.</strong> ${videoTools ? 'На фото я выделил Runway. Он подойдёт для этого шага.' : ''} Задай движение камеры и одно действие героя. ${sources.voice ? 'Пример из голосового' : 'Пример запроса'}: «Камера медленно приближается к ноутбуку. Рука переворачивает один лист. Остальные предметы лежат неподвижно». Сравни два дубля, меняя только движение камеры.</li>
        <li><strong>Собери и проверь ролик.</strong> Соедини кадры, добавь голос и короткие субтитры. Посмотри на телефоне со звуком и без: понятна ли идея, читаются ли титры и ясно ли, что делать дальше.</li>
      </ol>
      <div class="bot-ready-prompt"><strong>Запрос, который можно отправить агенту</strong><p>«Составь раскадровку вертикального видео на 30 секунд для [аудитории]. Из моих материалов возьми один приём для движения и один визуальный референс. Дай по каждому кадру таймкод, действие, ракурс, текст и звук. Покажи план перед генерацией».</p></div>
    </section>
    ${messageTime(time)}
  </article>`;
}

function showGuideExcerpt() {
  openModal('Лайфхаки по ИИ для видео', `<div class="bot-guide-sheet">
    <p class="bot-guide-label">Страница 1 · выделены пункты 1–2</p>
    <figure><img src="files/ai-video-guide.png" alt="Первая страница PDF: Лайфхаки по ИИ для видео"><span aria-hidden="true"></span></figure>
    <p><strong>1.</strong> Начни со списка кадров. <br><strong>2.</strong> Сначала сделай кадр, потом оживи его.</p>
    <a class="bot-open-pdf" href="files/ai-video-guide-highlight.pdf#page=1" target="_blank" rel="noopener">Открыть PDF целиком</a></div>`);
}

function showBotPhoto(photo) {
  const url = escapeHtml(photo.href);
  if (!photo.hasAttribute('data-photo-excerpt')) {
    return openModal('Фотография', `<img class="bot-reference-photo" src="${url}" alt="Присланная фотография">`);
  }
  openModal('Инструменты для ИИ-видео', `<figure class="bot-photo-excerpt">
    <div><img src="${url}" alt="Полный список инструментов для ИИ-видео" width="900" height="1120"><span aria-hidden="true"></span></div>
    <figcaption><strong>Runway.</strong> Возьми готовый кадр и опиши движение камеры и действие героя.</figcaption>
  </figure>`);
}
