'use strict';

const JULIA_TEXT = 'Матвей Привет!\n\nТебе, как моему любимому студенту скидываю список самых прикольных лайвхаков по использованию ии в создании видео, только однокурсникам не говори.';
const DUROV_TEXT = 'Матвей, спасибо большое тебе за помощь! В благодарность в голосовом расскажу тебе про топ инструментов искусственного интеллекта для создания крутых видео.';
const GUIDE_NAME = 'Лайфхаки по ИИ для видео.pdf';
const PHOTO_LIMIT = 12 * 1024 * 1024;
const BOT_FILE_LIMIT_MB = 100;
const BOT_FILE_LIMIT = BOT_FILE_LIMIT_MB * 1024 * 1024;
const chatLinkPattern = /https?:\/\/[^\s<>]+/gi;
const RECORD_LIMIT = 5 * 60 * 1000;
const conversationHistory = new Map();
const conversationDrafts = new Map();
const pendingBotMessages = [];
const timeFormat = new Intl.DateTimeFormat('ru', { hour: '2-digit', minute: '2-digit' });
let activeConversation = null;
let guideRequested = false;

function rememberMessage(message) {
  const messages = conversationHistory.get(message.threadId) || [];
  messages.push(message);
  conversationHistory.set(message.threadId, messages);
}

function refreshConversationView(threadIds) {
  if (phoneMessenger.hidden) return;
  if (activeConversation) {
    if (threadIds.has(activeConversation.threadId)) activeConversation.updateLog();
  } else {
    const page = phoneMessenger.querySelector('.msg-page:not(.outgoing)');
    if (page) page.innerHTML = chatRows();
    if (threadIds.has('sobrano') && model.thread?.id === 'sobrano') render();
  }
}

function deliverConversationMessages(messages) {
  const changedThreads = new Set();
  for (const message of messages) {
    message.id ||= demoMessageId();
    changedThreads.add(message.threadId);
    if (message.threadId === 'sobrano' && !model.started) {
      pendingBotMessages.push(message);
      continue;
    }
    rememberMessage(message);
    if (message.threadId === 'sobrano' && message.author !== 'bot') {
      queueBotResponse(message);
    }
  }
  refreshConversationView(changedThreads);
}

function conversationPreview(threadId) {
  const message = conversationHistory.get(threadId)?.at(-1);
  if (!message) return null;
  return { time: timeFormat.format(message.date), media: message.media?.type, text: messageSummary(message), sent: message.author !== 'bot' };
}

function messageTime(time, sent = false) {
  return `<span class="msg-message-time"><time>${time}</time>${sent ? icon('check') : ''}</span>`;
}

function messageLinks(text = '') {
  const links = [];
  for (const match of String(text ?? '').matchAll(chatLinkPattern)) {
    const raw = match[0].replace(/[.,!?;:)]+$/, '');
    try {
      links.push({ raw, index: match.index, url: new URL(raw) });
    } catch { /* Leave invalid URLs as plain text. */ }
  }
  return links;
}

function formatChatText(text) {
  text = String(text ?? '');
  let html = '';
  let offset = 0;
  for (const { raw, index, url } of messageLinks(text)) {
    html += escapeHtml(text.slice(offset, index));
    const reel = reelForUrl(url.href);
    if (reel) {
      const start = reelStartTime(url.href);
      html += `<a class="msg-reel-link" href="${escapeHtml(reelLink(reel, start))}" data-chat-reel="${reel.id}" data-reel-start="${start}">▶ Reels · ${escapeHtml(reel.caption)}</a>`;
    } else {
      html += `<a class="msg-external-link" href="${escapeHtml(url.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(raw)}</a>`;
    }
    offset = index + raw.length;
  }
  return html + escapeHtml(text.slice(offset));
}

function textBubble(text, time, sent, sender = '') {
  return `<article class="msg-bubble${sent ? ' sent' : ''}">
    ${sender ? `<strong class="msg-message-sender">${escapeHtml(sender)}</strong>` : ''}
    <p>${formatChatText(text)} <span class="msg-time-space" aria-hidden="true"></span></p>
    ${messageTime(time, sent)}
  </article>`;
}

function guidesBubble(time, sent) {
  return `<article class="msg-bubble msg-file-bubble${sent ? ' sent' : ''}">
    <a class="msg-file" href="files/ai-video-guide.pdf" download="${GUIDE_NAME}" data-guide
      aria-label="Скачать файл «${GUIDE_NAME}»">
      <span class="msg-file-preview">
        <img src="files/ai-video-guide.png" alt="">
        <span class="msg-file-download${guideRequested ? ' complete' : ''}">
          ${icon('download', 'file-arrow')}${icon('tick', 'file-check')}
        </span>
      </span>
      <span class="msg-file-details"><strong>${GUIDE_NAME}</strong><small>31,3 КБ</small></span>
    </a>
    ${messageTime(time, sent)}
  </article>`;
}

function demoVoicePlayer(cue) {
  const barsMarkup = demoVoice.wave.map(height => `<i style="--height:${height * 4}%"></i>`).join('');
  return `<div class="msg-wave-player" data-demo-player${cue ? ` data-cue-start="${cue.start}" data-cue-end="${cue.end}"` : ''}>
      <button type="button" class="msg-wave-play" aria-label="Воспроизвести голосовое сообщение">${icon('play')}</button>
      <div class="msg-wave-content">
        <div class="msg-wave-seek${cue ? ' cued' : ''}"${cue ? ` style="--cue-start:${cue.start / demoVoice.duration * 100}%;--cue-width:${(cue.end - cue.start) / demoVoice.duration * 100}%"` : ''}>
          <span class="msg-wave-bars" aria-hidden="true">${barsMarkup}</span>
          <span class="msg-wave-bars msg-wave-played" aria-hidden="true">${barsMarkup}</span>
          <input type="range" min="0" max="${Math.round(demoVoice.duration)}" step="1" value="0" aria-label="Перемотка голосового" aria-valuetext="0:00 из ${demoVoiceLength}">
        </div>
        <span class="msg-wave-duration">${demoVoiceLength}</span>
      </div>
      <audio src="${demoVoice.src}" preload="metadata" hidden></audio>
    </div>${cue ? `<button type="button" class="bot-voice-cue" data-play-cue>${icon('play')} Прослушать ${voiceTime(cue.start)}–${voiceTime(cue.end)}</button>` : ''}`;
}

function demoVoiceBubble(time, sent) {
  return `<article class="msg-bubble msg-demo-voice${sent ? ' sent' : ''}">
    ${demoVoicePlayer()}
    ${messageTime(time, sent)}
  </article>`;
}

function bindDemoVoice(player, showStatus, mediaUrl) {
  const audio = player.querySelector('audio');
  const button = player.querySelector('button');
  const seek = player.querySelector('input');
  const duration = player.querySelector('.msg-wave-duration');
  let seekTask;
  let pendingPosition;
  let pendingPlay = false;
  let stopAt;
  let playbackVersion = 0;

  function updateProgress() {
    const elapsed = Math.min(pendingPosition ?? audio.currentTime, demoVoice.duration);
    seek.value = Math.floor(elapsed);
    seek.setAttribute('aria-valuetext', `${voiceTime(elapsed)} из ${demoVoiceLength}`);
    player.style.setProperty('--wave-progress', `${elapsed / demoVoice.duration * 100}%`);
    duration.textContent = elapsed && !audio.ended ? `${voiceTime(elapsed)} / ${demoVoiceLength}` : demoVoiceLength;
  }

  function updateButton() {
    const playing = !audio.paused && !audio.ended;
    button.setAttribute('aria-label', playing ? 'Приостановить голосовое сообщение' : 'Воспроизвести голосовое сообщение');
    button.innerHTML = icon(playing ? 'pause' : 'play');
  }

  button.addEventListener('click', () => {
    if (!audio.paused) {
      audio.pause();
      return;
    }
    showStatus();
    audio.play().catch(error => {
      if (error.name !== 'AbortError') showStatus('Не удалось воспроизвести запись. Попробуй ещё раз.');
    });
  });
  async function loadSeekableCopy() {
    const response = await fetch(audio.currentSrc || audio.src);
    if (!response.ok) throw new Error('Unable to load recording');
    const blob = await response.blob();
    if (!player.isConnected) return;

    const resume = !audio.paused;
    const version = playbackVersion;
    await new Promise((resolve, reject) => {
      const events = new AbortController();
      const options = { once: true, signal: events.signal };
      audio.addEventListener('loadedmetadata', () => { events.abort(); resolve(); }, options);
      audio.addEventListener('error', () => { events.abort(); reject(audio.error); }, options);
      audio.src = mediaUrl(blob);
    });
    if (!player.isConnected) return;
    audio.currentTime = pendingPosition;
    if (version === playbackVersion && (resume || pendingPlay)) await audio.play();
  }

  async function seekTo(seconds, play = false) {
    const position = Math.min(seconds, demoVoice.duration - .01);
    const ranges = audio.seekable;
    const canSeek = Array.from({ length: ranges.length }, (_, index) => index)
      .some(index => position >= ranges.start(index) && position <= ranges.end(index));
    if (!seekTask && canSeek) {
      audio.currentTime = position;
      updateProgress();
      if (play) audio.play().catch(() => showStatus('Не удалось воспроизвести запись.'));
      return;
    }
    pendingPosition = position;
    pendingPlay ||= play;
    updateProgress();
    if (seekTask) return;
    seekTask = loadSeekableCopy();
    try {
      await seekTask;
    } catch (error) {
      if (player.isConnected && error?.name !== 'AbortError') showStatus('Не удалось перемотать запись. Попробуй ещё раз.');
    } finally {
      seekTask = undefined;
      pendingPosition = undefined;
      pendingPlay = false;
      updateProgress();
    }
  }
  seek.addEventListener('input', () => { stopAt = undefined; void seekTo(Number(seek.value)); });
  player.parentElement.querySelector('[data-play-cue]')?.addEventListener('click', () => {
    stopAt = Number(player.dataset.cueEnd);
    void seekTo(Number(player.dataset.cueStart), true);
  });
  audio.addEventListener('timeupdate', () => {
    if (stopAt && audio.currentTime >= stopAt) { audio.pause(); stopAt = undefined; }
    updateProgress();
  });
  audio.addEventListener('play', updateButton);
  audio.addEventListener('pause', updateButton);
  audio.addEventListener('voice-stop', () => {
    playbackVersion++;
    pendingPlay = false;
    stopAt = undefined;
    audio.pause();
  });
  audio.addEventListener('ended', () => {
    updateButton();
    audio.currentTime = 0;
    updateProgress();
  });
}

function seedMessages(thread) {
  if (thread.id === 'saved') return [];
  if (thread.id === 'julia') return [
    { text: JULIA_TEXT, time: thread.time },
    { media: { type: 'guide' }, time: thread.time }
  ];
  if (thread.id === 'durov') return [
    { text: DUROV_TEXT, time: '12:10' },
    { media: { type: 'demo-voice' }, time: '12:11' }
  ];
  if (thread.id === 'sobrano') return [];
  return [{ text: thread.preview, time: thread.time, sent: thread.sent, sender: thread.sender }];
}

function messageSummary(message) {
  const type = message.media?.type;
  return message.text || message.media?.name || ({ photo: 'Фотография', guide: GUIDE_NAME, 'demo-voice': demoVoiceSummary }[type]) || 'Голосовое сообщение';
}

async function attachmentFromFile(file) {
  const media = { type: 'file', blob: file, name: file.name };
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    if (await file.slice(0, 5).text() !== '%PDF-') return media;
    const demoGuide = await matchesDemoGuide(file);
    return { ...media, type: 'pdf', demoGuide };
  }
  const category = file.type.split('/')[0];
  if (category === 'image') media.type = 'photo';
  if (category === 'video' || category === 'audio') media.type = category;
  return media;
}

function attachmentBody(media, url) {
  const name = escapeHtml(media.name || '');
  if (media.type === 'photo') {
    const size = media.width && media.height ? ` width="${media.width}" height="${media.height}"` : '';
    return `<a class="msg-message-photo" href="${url}" download="${name}"><img src="${url}" alt="${escapeHtml(media.alt || 'Отправленная фотография')}"${size}></a>`;
  }
  if (media.type === 'pdf' || media.type === 'file') {
    return `<a class="msg-file-attachment" href="${url}" download="${name}">${icon('archive')}<span><strong>${name}</strong><small>${media.type === 'pdf' ? 'PDF' : 'Файл'}</small></span></a>`;
  }
  const video = media.type === 'video';
  const tag = video ? 'video' : 'audio';
  const label = video ? 'Видео' : (name ? 'Аудиофайл' : 'Голосовое сообщение');
  return `<div class="msg-message-${tag}"><${tag} src="${url}" controls preload="metadata"${video ? ' playsinline' : ''} aria-label="${label}"></${tag}>
    ${name ? `<a href="${url}" download="${name}">${name}</a>` : `<span>${label}</span>`}</div>`;
}

function bubbleMarkup(message, mediaUrl) {
  const { media, sender, sent, text } = message;
  const time = message.time || timeFormat.format(message.date);
  if (message.welcome) return showBotWelcome(time);
  if (message.answer) return showBotAnswer(message.answer, time, mediaUrl);
  if (!media) return textBubble(text, time, sent, sender);
  if (media.type === 'demo-voice') return demoVoiceBubble(time, sent);
  if (media.type === 'guide') return guidesBubble(time, sent);
  return `<article class="msg-bubble${sent ? ' sent' : ''} with-media">${attachmentBody(media, media.src || mediaUrl(media.blob))}
    ${text ? `<p>${formatChatText(text)}</p>` : ''}
    ${messageTime(time, sent)}
  </article>`;
}

function conversationMarkup(thread) {
  const botChat = thread.id === 'sobrano';
  return `<div class="msg-log" role="region" aria-label="История переписки" tabindex="0">
      <div class="msg-message-stack"></div>
      <div class="msg-bubble bot-typing" role="status" hidden><i></i><i></i><i></i><span>Собрано печатает…</span></div>
      <span class="msg-sr" role="status" data-download-status></span>
    </div>
    <form class="msg-composer" aria-label="Новое сообщение">
      <p class="msg-conversation-status" role="status" hidden></p>
      <div class="msg-reply-draft" hidden></div>
      <div class="msg-attachment-draft" hidden></div>
      <div class="msg-emoji-picker glass" hidden>${['👍', '❤️', '😊', '😂', '🙏', '✨'].map(emoji => `<button type="button" data-insert-emoji="${emoji}">${emoji}</button>`).join('')}</div>
      <div class="msg-compose-row">
        <button type="button" class="glass icon-button attach-button" data-attach aria-label="${botChat ? 'Прикрепить файл' : 'Прикрепить фото'}">${icon('paperclip')}</button>
        <input type="file"${botChat ? '' : ' accept="image/*"'} class="msg-file-input" hidden>
        <div class="msg-compose-field glass">
          <textarea aria-label="Сообщение" placeholder="Сообщение" rows="1" maxlength="4000"></textarea>
          <span class="msg-record-label" aria-live="off" hidden><i></i><span data-record-time>0:00</span> Запись</span>
          <button type="button" data-emoji-picker aria-label="Эмодзи" aria-expanded="false">${icon('sticker')}</button>
          <button type="submit" class="icon-button send-button" aria-label="Отправить сообщение" hidden>${icon('send')}</button>
        </div>
        <button type="button" class="glass icon-button voice-button" data-voice aria-label="Записать голосовое сообщение">${icon('mic')}</button>
      </div>
    </form>`;
}

function mountConversation(thread) {
  const form = phoneMessenger.querySelector('.msg-composer');
  const log = phoneMessenger.querySelector('.msg-log');
  const stack = log.querySelector('.msg-message-stack');
  const field = form.querySelector('textarea');
  const fileInput = form.querySelector('.msg-file-input');
  const attachButton = form.querySelector('[data-attach]');
  const voice = form.querySelector('[data-voice]');
  const recordLabel = form.querySelector('.msg-record-label');
  const recordTime = form.querySelector('[data-record-time]');
  const send = form.querySelector('[type=submit]');
  const status = form.querySelector('[role=status]');
  const draft = form.querySelector('.msg-attachment-draft');
  const emojiToggle = form.querySelector('[data-emoji-picker]');
  const emojis = form.querySelector('.msg-emoji-picker');
  const objectUrls = new Map();
  let attachment = null;
  let draftUrl = null;
  let recording = null;
  let waitingForMic = false;
  let mounted = true;
  let messagesShown = 0;
  let anchorAnswer = null;
  let alignAnswerUntil = 0;
  let validatingFile = false;
  let replyTo = null;
  const messageActions = bindMessageActions({ thread, log, form, setReply });

  function showStatus(text = '') {
    status.hidden = !text;
    status.textContent = text;
  }

  function updateButtons() {
    const recordingAudio = Boolean(recording);
    const hasMessage = Boolean(field.value.trim() || attachment);
    field.disabled = recordingAudio;
    field.hidden = recordingAudio;
    recordLabel.hidden = !recordingAudio;
    attachButton.disabled = recordingAudio || waitingForMic || validatingFile;
    emojiToggle.hidden = recordingAudio;
    voice.hidden = hasMessage && !recordingAudio;
    voice.disabled = waitingForMic;
    voice.classList.toggle('recording', recordingAudio);
    voice.setAttribute('aria-label', recordingAudio ? 'Остановить запись' : 'Записать голосовое сообщение');
    voice.innerHTML = icon(recordingAudio ? 'stop' : 'mic');
    send.hidden = !hasMessage || recordingAudio;
    send.disabled = waitingForMic || validatingFile;
  }

  function scrollToLatest() { log.scrollTop = log.scrollHeight; }

  function alignAnswer() {
    if (!mounted || !anchorAnswer || performance.now() > alignAnswerUntil) return;
    const offset = anchorAnswer.getBoundingClientRect().top - log.getBoundingClientRect().top;
    log.scrollTo({ top: log.scrollTop + offset - 8, behavior: 'auto' });
  }

  function mediaUrl(blob) {
    if (!objectUrls.has(blob)) objectUrls.set(blob, URL.createObjectURL(blob));
    return objectUrls.get(blob);
  }

  function appendBubble(message, key) {
    const template = document.createElement('template');
    template.innerHTML = bubbleMarkup(message, mediaUrl);
    const bubble = template.content.firstElementChild;
    if (message.replyTo) bubble.insertAdjacentHTML('afterbegin', `<div class="msg-reply-quote"><strong>${escapeHtml(message.replyTo.from)}</strong><span>${escapeHtml(message.replyTo.summary)}</span></div>`);
    if (message.forwardedFrom) bubble.insertAdjacentHTML('afterbegin', `<div class="msg-forwarded-from">Переслано от <strong>${escapeHtml(message.forwardedFrom)}</strong></div>`);
    messageActions.register(bubble, message, key);
    bubble.querySelectorAll('[data-demo-player]').forEach(player => bindDemoVoice(player, showStatus, mediaUrl));
    stack.append(bubble);
    stack.querySelector('.msg-saved-empty')?.remove();
    return bubble;
  }

  function updateLog() {
    const messages = conversationHistory.get(thread.id) || [];
    const addedMessages = messagesShown < messages.length;
    let answer;
    for (let index = messagesShown; index < messages.length; index++) {
      const message = messages[index];
      const bubble = appendBubble({ ...message, sent: message.author !== 'bot' }, `sent-${index}`);
      if (message.answer && index === messages.length - 1) answer = bubble;
    }
    messagesShown = messages.length;
    const typing = log.querySelector('.bot-typing');
    const isTyping = thread.id === 'sobrano' && botReplies.length > 0;
    const startedTyping = isTyping && typing.hidden;
    typing.hidden = !isTyping;
    const subtitle = phoneMessenger.querySelector('.msg-thread-title p');
    if (thread.id === 'sobrano' && subtitle) subtitle.textContent = isTyping ? 'печатает…' : (thread.subtitle || 'бот');
    if (addedMessages) anchorAnswer = answer || null;
    if (answer) {
      alignAnswerUntil = performance.now() + 1200;
      requestAnimationFrame(() => requestAnimationFrame(alignAnswer));
    } else if (addedMessages || startedTyping) {
      scrollToLatest();
    }
  }

  function setReply(message) {
    replyTo = message;
    const strip = form.querySelector('.msg-reply-draft');
    strip.hidden = !message;
    strip.innerHTML = message ? `<div class="msg-reply-quote"><strong>${escapeHtml(message.from)}</strong><span>${escapeHtml(message.summary)}</span></div><button type="button" data-cancel-reply aria-label="Отменить ответ">${icon('close')}</button>` : '';
    if (message) field.focus({ preventScroll: true });
    scrollToLatest();
  }

  function setAttachment(media) {
    if (draftUrl) URL.revokeObjectURL(draftUrl);
    attachment = media;
    draftUrl = media && ['photo', 'voice'].includes(media.type) ? URL.createObjectURL(media.blob) : null;
    draft.hidden = !media;
    draft.innerHTML = '';
    if (media) {
      const preview = media.type === 'photo'
        ? `<img src="${draftUrl}" alt="Выбранная фотография"><span>${escapeHtml(media.name)}</span>`
        : media.type === 'voice'
          ? `<audio src="${draftUrl}" preload="metadata" controls aria-label="Прослушать запись"></audio>`
          : `${icon(({ video: 'video', audio: 'mic' })[media.type] || 'archive')}<span>${escapeHtml(media.name)}</span>`;
      draft.innerHTML = preview + `<button type="button" data-remove-attachment aria-label="Убрать вложение">${icon('close')}</button>`;
    }
    updateButtons();
    scrollToLatest();
  }

  const supportsFieldSizing = CSS.supports('field-sizing', 'content');

  function resizeField() {
    field.style.height = 'auto';
    if (field.scrollHeight) field.style.height = `${field.scrollHeight}px`;
  }

  let fieldObserver;
  if (!supportsFieldSizing) {
    let previousWidth;
    fieldObserver = new ResizeObserver(([{ contentRect: { width } }]) => {
      if (width === previousWidth) return;
      previousWidth = width;
      resizeField();
    });
    fieldObserver.observe(field);
  }

  function changeText() {
    const atBottom = log.scrollHeight - log.clientHeight - log.scrollTop < 8;
    if (field.value) conversationDrafts.set(thread.id, field.value);
    else conversationDrafts.delete(thread.id);
    updateButtons();
    if (!supportsFieldSizing) resizeField();
    if (atBottom) scrollToLatest();
  }

  async function chooseAttachment() {
    const file = fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    const botChat = thread.id === 'sobrano';
    const limit = botChat ? BOT_FILE_LIMIT : PHOTO_LIMIT;
    if (file.size > limit) return showStatus(`Выбери файл размером до ${limit / (1024 * 1024)} МБ.`);
    if (!botChat && !file.type.startsWith('image/')) return showStatus('Выбери файл изображения.');
    validatingFile = true;
    updateButtons();
    try {
      const media = await attachmentFromFile(file);
      if (!mounted) return;
      setAttachment(media);
      showStatus();
    } catch {
      if (mounted) showStatus('Не удалось прочитать файл. Попробуй выбрать его ещё раз.');
    } finally {
      validatingFile = false;
      if (mounted) {
        updateButtons();
        if (attachment?.blob === file) send.focus({ preventScroll: true });
      }
    }
  }

  function stopRecording() {
    if (recording?.recorder.state === 'recording') recording.recorder.stop();
  }

  async function toggleRecording() {
    if (recording) return stopRecording();
    if (waitingForMic || attachment || field.value.trim()) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder !== 'function') {
      return showStatus('В этом браузере запись недоступна.');
    }

    waitingForMic = true;
    updateButtons();
    showStatus('Разреши доступ к микрофону, чтобы записать сообщение.');
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      const start = Date.now();
      const session = { recorder, stream, timer: null };
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = () => {
        clearInterval(session.timer);
        stream.getTracks().forEach(track => track.stop());
        if (recording === session) recording = null;
        if (!mounted) return;
        const blob = new Blob(chunks, { type: recorder.mimeType || chunks[0]?.type });
        if (blob.size) {
          setAttachment({ type: 'voice', blob });
          showStatus();
          send.focus({ preventScroll: true });
        } else {
          showStatus('Запись пустая. Попробуй ещё раз.');
          updateButtons();
        }
      };
      recorder.onerror = () => {
        if (mounted) showStatus('Запись прервалась. Попробуй ещё раз.');
        stopRecording();
      };
      recorder.start(250);
      recording = session;
      recordTime.textContent = '0:00';
      showStatus();
      session.timer = setInterval(() => {
        const elapsed = Date.now() - start;
        recordTime.textContent = `${Math.floor(elapsed / 60000)}:${String(Math.floor(elapsed / 1000) % 60).padStart(2, '0')}`;
        if (elapsed >= RECORD_LIMIT) stopRecording();
      }, 250);
    } catch (error) {
      stream?.getTracks().forEach(track => track.stop());
      if (mounted) showStatus(error.name === 'NotAllowedError'
        ? 'Нет доступа к микрофону. Разреши его в настройках браузера.'
        : 'Не удалось включить микрофон. Проверь, что он подключён.');
    } finally {
      waitingForMic = false;
      if (mounted) updateButtons();
    }
  }

  function toggleEmojiPicker(open) {
    emojis.hidden = !open;
    emojiToggle.setAttribute('aria-expanded', String(open));
  }

  form.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-cancel-reply')) setReply(null);
    if (button.hasAttribute('data-attach')) fileInput.click();
    if (button.hasAttribute('data-voice')) toggleRecording();
    if (button.hasAttribute('data-remove-attachment')) setAttachment(null);
    if (button.hasAttribute('data-emoji-picker')) toggleEmojiPicker(emojis.hidden);
    if (button.dataset.insertEmoji) {
      field.setRangeText(button.dataset.insertEmoji, field.selectionStart, field.selectionEnd, 'end');
      toggleEmojiPicker(false);
      changeText();
      field.focus({ preventScroll: true });
    }
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const text = field.value.trim();
    if ((!text && !attachment) || recording || waitingForMic || validatingFile) return;

    const message = { threadId: thread.id, text, media: attachment, date: Date.now(), replyTo };
    setReply(null);
    conversationDrafts.delete(thread.id);
    field.value = '';
    setAttachment(null);
    changeText();
    toggleEmojiPicker(false);
    showStatus();
    if (!message.media) field.focus({ preventScroll: true });
    deliverConversationMessages([message]);
  });
  field.addEventListener('input', changeText);
  field.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && !matchMedia('(pointer: coarse)').matches) {
      event.preventDefault();
      form.requestSubmit(send);
    }
  });
  fileInput.addEventListener('change', chooseAttachment);
  log.addEventListener('click', event => {
    const section = event.target.closest('.bot-answer');
    if (section) {
      if (event.target.closest('[data-bot-guide], [data-bot-photo], [data-chat-reel]')) {
        log.querySelectorAll('.bot-voice-extra audio').forEach(audio => audio.dispatchEvent(new Event('voice-stop')));
      }
      if (event.target.closest('[data-bot-guide]')) return showGuideExcerpt();
      const voiceCard = event.target.closest('[data-bot-voice]');
      if (voiceCard) {
        const extra = section.querySelector('.bot-voice-extra');
        extra.hidden = !extra.hidden;
        voiceCard.setAttribute('aria-expanded', String(!extra.hidden));
        if (!extra.hidden) extra.querySelector('[data-play-cue]').focus({ preventScroll: true });
        else extra.querySelector('audio')?.dispatchEvent(new Event('voice-stop'));
        return;
      }
      const photo = event.target.closest('[data-bot-photo]');
      if (photo) {
        event.preventDefault();
        return showBotPhoto(photo);
      }
    }
    const link = event.target.closest('[data-guide]');
    if (!link) return;
    const badge = link.querySelector('.msg-file-download');
    badge.classList.remove('complete');
    badge.classList.add('loading');
    guideRequested = true;
    setTimeout(() => {
      badge.classList.replace('loading', 'complete');
      link.setAttribute('aria-label', `Скачать ещё раз «${GUIDE_NAME}»`);
      if (mounted) log.querySelector('[data-download-status]').textContent = 'PDF передан браузеру для скачивания.';
    }, 420);
  });
  log.addEventListener('load', event => {
    if (!event.target.matches?.('.msg-message-photo img')) return;
    if (anchorAnswer) requestAnimationFrame(alignAnswer);
    else scrollToLatest();
  }, true);

  log.addEventListener('wheel', () => { alignAnswerUntil = 0; }, { passive: true });
  log.addEventListener('touchstart', () => { alignAnswerUntil = 0; }, { passive: true });

  stack.innerHTML = thread.id === 'saved' && !conversationHistory.get('saved')?.length
    ? '<p class="msg-saved-empty">Здесь будут сохранённые сообщения</p>'
    : '<div class="msg-day">' + (thread.id === 'durov' ? 'Вчера' : 'Сегодня') + '</div>';
  seedMessages(thread).forEach((message, index) => appendBubble(message, `seed-${index}`));
  field.value = conversationDrafts.get(thread.id) || '';
  changeText();
  updateLog();


  return {
    threadId: thread.id,
    updateLog,
    snapshotDraft: () => ({ attachment, replyTo }),
    restoreScroll(top) {
      alignAnswerUntil = 0;
      log.scrollTop = top;
    },
    restoreDraft(state) {
      setAttachment(state.attachment);
      setReply(state.replyTo);
    },
    dispose() {
      mounted = false;
      fieldObserver?.disconnect();
      messageActions.dispose();
      log.querySelectorAll('audio').forEach(audio => audio.pause());
      if (recording) {
        clearInterval(recording.timer);
        stopRecording();
        recording.stream.getTracks().forEach(track => track.stop());
      }
      if (draftUrl) URL.revokeObjectURL(draftUrl);
      for (const url of objectUrls.values()) URL.revokeObjectURL(url);
    }
  };
}

function closeConversation() {
  activeConversation?.dispose();
  activeConversation = null;
}
