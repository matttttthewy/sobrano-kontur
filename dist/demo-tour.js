'use strict';

(() => {
  const panel = document.querySelector('#demo-tour');
  const phoneStage = phoneShell.closest('.phone-stage');
  const stackedLayout = matchMedia('(max-width: 899px)');
  const mobileLayout = matchMedia('(max-width: 650px), (max-height: 500px) and (pointer: coarse)');
  const title = panel.querySelector('[data-tour-title]');
  const copy = panel.querySelector('[data-tour-copy]');
  const progress = panel.querySelector('[data-tour-progress]');
  const action = panel.querySelector('.demo-tour-action');
  const back = panel.querySelector('.demo-tour-back');
  const restart = panel.querySelector('[data-tour-restart]');
  const highlight = document.querySelector('.demo-tour-target');
  const toolbarToggle = document.querySelector('.demo-tour-toggle');
  const question = 'Как создать короткое видео с помощью ИИ-агента?';
  const selectedReel = 'claude-code';
  const selectedReelIndex = reelIndex(selectedReel);
  const composer = '#messenger .msg-composer textarea';
  const composerField = '#messenger .msg-compose-field';
  const send = '#messenger .msg-composer [type="submit"]:not([hidden])';
  const sourceCard = '.bot-answer .bot-source';
  const durovsVoice = '#messenger .msg-log .msg-demo-voice[data-message-key="seed-1"]';
  const forward = '[data-message-action="forward"]';
  const voiceRecipient = '[data-forward-to="sobrano"]';
  const demoBot = 'sobrano';
  const total = 8;
  const visited = new Set();
  const checkpoints = [];
  let active = false;
  let frame = 0;
  let current = null;
  let highlighted = null;
  let copiedReel = '';
  let attachStatus = '';
  let trackedMotion = false;
  let attachmentRequest;

  function find(selector) {
    return selector && [...phoneShell.querySelectorAll(selector)].find(element =>
      !element.closest('[hidden], [inert]') && element.getClientRects().length);
  }

  function click(selector) {
    find(selector)?.click();
  }

  function fillComposer(value) {
    const field = find(composer);
    if (!field) return;
    field.value = value;
    field.dispatchEvent(new Event('input', { bubbles: true }));
    if (!mobileLayout.matches) field.focus({ preventScroll: true });
  }

  function reveal(element) {
    for (let parent = element?.parentElement; parent && parent !== phoneShell; parent = parent.parentElement) {
      if (parent.matches('.ig-reel-list')) continue;
      const style = getComputedStyle(parent);
      if (!/auto|scroll/.test(style.overflowX + style.overflowY)) continue;
      const box = element.getBoundingClientRect();
      const bounds = parent.getBoundingClientRect();
      if (parent.scrollHeight > parent.clientHeight) {
        const height = Math.min(box.height, parent.clientHeight - 24);
        if (box.top < bounds.top + 12) parent.scrollTop += box.top - bounds.top - 12;
        else if (box.top + height > bounds.bottom - 12) parent.scrollTop += box.top + height - bounds.bottom + 12;
      }
      if (parent.scrollWidth > parent.clientWidth) {
        if (box.left < bounds.left + 8) parent.scrollLeft += box.left - bounds.left - 8;
        else if (box.right > bounds.right - 8) parent.scrollLeft += box.right - bounds.right + 8;
      }
    }
    if (mobileLayout.matches && element) {
      const box = element.getBoundingClientRect();
      const viewport = window.visualViewport;
      const bottom = Math.min((viewport?.offsetTop || 0) + (viewport?.height || innerHeight) - 12,
        panel.getBoundingClientRect().top - 6);
      const top = (viewport?.offsetTop || 0) + 8;
      const visibleHeight = Math.max(32, bottom - top);
      const targetHeight = Math.min(box.height, visibleHeight);
      if (box.top < top) window.scrollBy(0, box.top - top);
      else if (box.top + targetHeight > bottom) window.scrollBy(0, box.top + targetHeight - bottom);
    }
  }

  function step(number, key, heading, body, target = '', label = '', run) {
    return { number, key, heading, body, target, label, run: run || (() => click(target)) };
  }

  function app(number, id, heading, body) {
    if (activePhoneApp === id && phoneSwitcher.hidden) return null;
    const label = phoneApps.get(id).name;
    if (phoneSwitcher.hidden && !activePhoneApp) {
      return step(number, id, heading, body, `[aria-controls="${id}"]`, `Открыть ${label}`);
    }
    return step(number, 'home-' + id, heading, body + ' Нажми на нижнюю полоску, чтобы вернуться на рабочий стол.',
      phoneSwitcher.hidden ? '.phone-system-bar' : '[data-phone-desktop]', 'На рабочий стол');
  }

  function chat(number, id, heading, body, folder = 'all') {
    const enter = app(number, 'messenger', heading, body);
    if (enter) return enter;
    if (model.thread?.id === id) return null;
    if (model.thread) return step(number, 'back-' + id, heading, body, '[data-action="list"]', 'К списку чатов');
    if (model.section !== 'chats') return step(number, 'chats-' + id, heading, body, '[data-section="chats"]', 'Открыть чаты');
    if (model.folder !== folder) {
      return step(number, 'folder-' + id, heading, body, `[data-folder="${folder}"]`, folder === 'personal' ? 'Папка Personal' : 'Папка «Все»');
    }
    if (model.query) {
      return step(number, 'clear-' + id, heading, 'Очисти поиск, чтобы увидеть нужный чат.', '#messenger input[type="search"]', 'Очистить поиск', () => {
        const search = find('#messenger input[type="search"]');
        if (!search) return;
        search.value = '';
        search.dispatchEvent(new Event('input', { bubbles: true }));
      });
    }
    return step(number, 'chat-' + id, heading, body, `[data-thread="${id}"]`, `Открыть «${threads.find(thread => thread.id === id).name}»`);
  }

  function typeStep(number, key, heading, body, value, label, matches) {
    const field = find(composer);
    if (matches(field?.value.trim() || '')) return step(number, key + '-send', heading, body, send, 'Отправить');
    if (field?.value.trim()) return step(number, key + '-draft', heading, body, composerField, 'Указать текст для этого шага', () => fillComposer(value));
    return step(number, key, heading, body, composerField, label, () => fillComposer(value));
  }

  async function attachGuide() {
    const fileInput = phoneMessenger.querySelector('.msg-file-input');
    if (!fileInput || attachStatus === 'loading') return;
    const request = new AbortController();
    attachmentRequest = request;
    attachStatus = 'loading';
    schedule();
    try {
      const response = await fetch('files/ai-video-guide.pdf', { signal: request.signal });
      if (!response.ok) throw new Error('PDF unavailable');
      const file = new File([await response.blob()], GUIDE_NAME, { type: 'application/pdf' });
      if (request.signal.aborted || !fileInput.isConnected || model.thread?.id !== demoBot) return;
      const transfer = new DataTransfer();
      transfer.items.add(file);
      fileInput.files = transfer.files;
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      attachStatus = '';
    } catch {
      if (!request.signal.aborted) attachStatus = 'error';
    } finally {
      if (attachmentRequest === request) {
        attachmentRequest = null;
        if (attachStatus === 'loading') attachStatus = '';
        schedule();
      }
    }
  }

  function reelStep() {
    if (copiedReel) {
      return app(2, 'messenger', activePhoneApp ? 'Выхожу из Instagram' : 'Снова открываю Telegram',
        activePhoneApp ? 'Ссылка скопирована. Теперь вернёмся в Telegram.' : 'Открой Telegram, чтобы отправить ссылку в «Собрано».')
        || chat(2, demoBot, 'Возвращаюсь к боту', 'Открой чат «Собрано», чтобы добавить найденный ролик.')
        || typeStep(2, 'link', 'Отправляю ссылку', 'Вставь ссылку в сообщение и отправь. Бот подтвердит, что получил Reels.', copiedReel, 'Вставить ссылку',
          text => messageLinks(text).some(({ url }) => reelForUrl(url.href)));
    }
    if (activePhoneApp === 'messenger' && model.thread?.id === demoBot && !visited.has('reel-search')) {
      return step(2, 'read-welcome', 'Читаю инструкцию бота', 'Бот показал, что ему можно отправить и как задать вопрос по сохранённому. Теперь начну собирать материалы. Нажми на нижнюю полоску, чтобы выйти на рабочий стол.',
        phoneSwitcher.hidden ? '.phone-system-bar' : '[data-phone-desktop]', 'На рабочий стол');
    }
    visited.add('reel-search');
    const enter = app(2, 'instagram', 'Открываю Instagram', 'Первый материал хочу найти среди коротких видео. Открой Instagram.');
    if (enter) return enter;
    if (ig.sheet) return step(2, 'copy', 'Копирую ссылку', 'В меню «Поделиться» выбираю «Копировать ссылку».', '[data-ig-copy]', 'Копировать ссылку');
    if (ig.view !== 'reels') return step(2, 'reels', 'Перехожу в Reels', 'Нажми на вкладку Reels внизу. Полистаем ленту и найдём пример для нашего видео.', '[data-ig-page="reels"]', 'Открыть Reels');
    if (reelMedia[ig.index]?.id !== selectedReel) {
      const nextIndex = ig.index + Math.sign(selectedReelIndex - ig.index);
      return step(2, 'reel-find-' + ig.index, 'Листаю Reels', 'Свайпни снизу вверх или нажми «Следующий ролик». В самом конце найдём видео «Что можно собрать с помощью Claude Code».',
        '.ig-reels-tabs', 'Следующий ролик', () => reelView?.jump(nextIndex));
    }
    return step(2, 'reel-share', 'Последний Reels — тот самый', 'В этом видео показывают, что можно собрать с Claude Code. Нажми «Поделиться», чтобы сохранить ссылку у бота.', `[data-ig-item="${selectedReel}"] [data-ig-share]`, 'Поделиться');
  }

  function pdfStep() {
    if (!guideRequested) {
      return chat(3, 'julia', 'Забираю PDF у Юлии', 'Юлия прислала мне список приёмов для видео. Её чат в папке Personal.', 'personal')
        || step(3, 'pdf-download', 'Скачиваю PDF', 'В переписке с Юлией нажми на PDF «Лайфхаки по ИИ для видео».', '[data-guide]', 'Скачать PDF');
    }
    const enter = chat(3, demoBot, 'Добавляю PDF', 'Вернусь в «Собрано» и приложу файл, который прислала Юлия.');
    if (enter) return enter;
    if (find('#messenger .msg-attachment-draft:not([hidden])')) {
      return step(3, 'pdf-send', 'Отправляю PDF', 'Документ прикреплён. Отправь, чтобы бот добавил его к ролику.', send, 'Отправить PDF');
    }
    return step(3, 'pdf-attach', 'Прикрепляю PDF', 'Выбери скачанный файл через скрепку. Для демо можно выбрать этот же PDF кнопкой ниже.',
      '#messenger [data-attach]', attachStatus === 'loading' ? 'Загружаю PDF…' : attachStatus === 'error' ? 'Повторить выбор PDF' : 'Выбрать PDF из демо', attachGuide);
  }

  function openVoiceMenu() {
    find(durovsVoice)?.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
  }

  function voiceStep() {
    const alreadyRead = !threads.find(thread => thread.id === 'durov').unread;
    const enter = chat(4, 'durov', 'Открываю переписку с Павлом Дуровым', alreadyRead
      ? 'Во вкладке «Все» откроем переписку с Павлом Дуровым. Он прислал совет о движении камеры для ролика с ИИ.'
      : 'Во вкладке «Все» я заметил непрочитанное сообщение от Павла Дурова. Давай откроем переписку. Он прислал совет о движении камеры для ролика с ИИ.');
    if (enter) return enter;
    if (find('[data-submit-forward]:not([hidden]):not(:disabled)') && find(voiceRecipient)?.getAttribute('aria-pressed') === 'true') {
      return step(4, 'voice-confirm', 'Подтверждаю пересылку', 'Получатель выбран. Нажми «Переслать».', '[data-submit-forward]', 'Переслать');
    }
    if (find(voiceRecipient)) return step(4, 'voice-recipient', 'Выбираю «Собрано»', 'В списке получателей выбери «Собрано».', voiceRecipient, 'Выбрать «Собрано»');
    if (find(forward)) return step(4, 'voice-forward', 'Открываю пересылку', 'В меню голосового нажми «Переслать».', forward, 'Переслать');
    return step(4, 'voice-menu', 'Открываю меню голосового',
      'Нажми на голосовое правой кнопкой мыши или открой меню кнопкой ниже.',
      durovsVoice, 'Действия с голосовым', openVoiceMenu);
  }

  function photoStep() {
    const enter = app(5, 'photos', 'Добавляю фото', 'В «Фото» у меня сохранена шпаргалка с инструментами для ИИ-видео.');
    if (enter) return enter;
    if (photoPanel === 'progress') {
      if (photoTransfer?.error) return step(5, 'photo-retry', 'Пробую снова отправить фото', 'Загрузка прервалась. Вернись к отправке и повтори её.', '[data-photo-telegram]', 'Попробовать ещё раз');
      return step(5, 'photo-progress', 'Фото отправляется', 'Дождись подтверждения отправки. Потом можно открыть чат прямо отсюда.');
    }
    if (photoPanel === 'telegram') {
      const recipient = '[data-photo-recipient="sobrano"]';
      return find(recipient)?.getAttribute('aria-pressed') === 'true'
        ? step(5, 'photo-send', 'Отправляю фотографию', 'Получатель «Собрано» выбран. Теперь отправь снимок.', '[data-photo-send]', 'Отправить фото')
        : step(5, 'photo-recipient', 'Выбираю «Собрано»', 'В Telegram выбери чат «Собрано».', recipient, 'Выбрать «Собрано»');
    }
    if (photoPanel === 'share') return step(5, 'photo-telegram', 'Выбираю, куда отправить фото', 'Нажми «Собрано» в быстрых получателях. Можно и через Telegram: открой его и выбери чат «Собрано».', '[data-photo-quick="sobrano"]', 'Выбрать «Собрано»');
    if (photoPanel) return step(5, 'photo-close', 'Возвращаюсь к снимку', 'Закрой панель, чтобы снова увидеть фото.', '[data-photo-dismiss][aria-label]', 'Закрыть панель');
    if (library[photoIndex]?.videoTools) return step(5, 'photo-share', 'Делюсь шпаргалкой', 'На снимке мой список инструментов. Нажми «Поделиться».', '[data-photo-share]', 'Поделиться фото');
    if (photoIndex !== null) return step(5, 'photo-back', 'Ищу шпаргалку', 'Вернись к медиатеке и открой «Инструменты для ИИ-видео».', '[data-photo-back]', 'К фотографиям');
    if (photoSection !== 'library') return step(5, 'photo-library', 'Открываю медиатеку', 'Перейди в «Медиатеку», чтобы найти мою шпаргалку.', '[data-photo-section="library"]', 'Медиатека');
    if (photoSelecting) return step(5, 'photo-cancel-select', 'Ищу один снимок', 'Выйди из режима выбора, чтобы открыть шпаргалку.', '[data-photo-select]', 'Отменить выбор');
    return step(5, 'photo-find', 'Ищу шпаргалку', 'В предпоследнем ряду, посередине, открой фото «Инструменты для ИИ-видео».', '.photos-tools-thumb', 'Открыть нужное фото');
  }

  const completeSources = source => Boolean(source?.reel && source.pdf && source.voice && source.photo);

  function sourceStep(index) {
    const answer = `.bot-answer[data-message-key="sent-${index}"]`;
    if (activePhoneApp === 'instagram' && returnToChat?.id === demoBot) {
      return step(7, 'source-reel-back', 'Смотрю нужный момент', 'Ролик открылся сразу на нужном фрагменте. Потом вернись к ответу стрелкой вверху.', '[data-ig-back-chat]', 'К ответу');
    }
    const enter = chat(7, demoBot, 'Проверяю источники', 'В ответе можно открыть именно тот фрагмент, который пригодился боту.');
    if (enter) return enter;
    if (find('#messenger .msg-modal')) {
      const photo = find('.bot-photo-excerpt');
      return step(7, photo ? 'source-photo-modal' : 'source-pdf-modal', photo ? 'Смотрю выделение на фото' : 'Проверяю пункты в PDF',
        photo ? 'На снимке отмечен Runway. Закрой фото, чтобы вернуться к плану.' : 'На первой странице выделены шаги про раскадровку и готовый кадр. Отсюда можно открыть PDF целиком.',
        '[data-action="close-modal"]', 'К ответу');
    }
    if (!visited.has('reel')) return step(7, 'source-reel', 'Проверяю Reels', 'Первый источник ведёт сразу к фрагменту ролика.', answer + ' [data-chat-reel]', 'Открыть фрагмент Reels');
    const voiceCard = answer + ' [data-bot-voice]';
    const cue = answer + ' .bot-voice-extra:not([hidden]) [data-play-cue]';
    if (!visited.has('voice')) {
      return find(cue)
        ? step(7, 'source-listen', 'Слушаю совет', 'Нажми воспроизведение фрагмента про движение камеры и действие героя.', cue, 'Послушать фрагмент')
        : step(7, 'source-voice', 'Нахожу момент в голосовом', 'Бот отметил нужный таймкод. Открой карточку голосового.', voiceCard, 'Открыть голосовое');
    }
    if (find(cue)) return step(7, 'source-close-voice', 'Возвращаюсь к ответу', 'Когда послушаешь совет, сверни голосовое и перейди к PDF.', voiceCard, 'Свернуть голосовое');
    if (!visited.has('pdf')) return step(7, 'source-pdf', 'Сверяюсь с PDF', 'Открываю карточку PDF, чтобы посмотреть выделенные пункты.', answer + ' [data-bot-guide]', 'Открыть PDF');
    if (!visited.has('photo')) return step(7, 'source-photo', 'Возвращаюсь к фото', 'В ответе есть снимок из медиатеки. Открой его, чтобы увидеть, какой инструмент пригодится.', answer + ' [data-bot-photo]', 'Открыть фото');
    return step(7, 'plan', 'У меня есть план ролика', 'Ниже — раскадровка, выбор инструмента и готовый запрос для агента. Когда прочитаешь, перейди к финалу.',
      answer + ' .bot-answer-steps > p', 'К финалу', () => visited.add('plan'));
  }

  function nextStep() {
    if (!model.started) {
      const enter = app(1, 'messenger', 'Привет, я Матвей!', 'Я на третьем курсе и хочу сделать ролик с ИИ. Покажу, как с «Собрано» сохраняю полезное и нахожу ответы в своих материалах. Так я быстрее перехожу от идеи к делу. Начнём с Telegram.');
      return enter
        || chat(1, demoBot, 'Открываю чат с «Собрано»', 'В Telegram найди чат с ботом «Собрано». Зайдём и посмотрим, что он умеет.')
        || step(1, 'start', 'Запускаю «Собрано»', 'Нажми «Старт». Бот коротко объяснит, как он работает.', '[data-action="start"]', 'Нажать «Старт»');
    }
    const sources = botSources();
    const messages = conversationHistory.get(demoBot) || [];
    if (!messages.some(message => message.welcome) && botReplies.some(reply => reply.welcome)) {
      return step(1, 'welcome-wait', 'Жду инструкцию', 'Сейчас бот коротко объяснит, как с ним работать.', '.bot-typing:not([hidden])');
    }
    if (!sources.reel) return reelStep();
    if (!sources.pdf) return pdfStep();
    if (!sources.voice) return voiceStep();
    if (!sources.photo && !visited.has('voice-received') && activePhoneApp === 'messenger' && model.thread?.id === demoBot) {
      return step(4, 'voice-received', 'Голосовое уже в «Собрано»', 'Пересланное голосовое появилось в чате. Давай добавим ещё один материал — скриншот, который я сохранил в «Фото» пару дней назад.',
        '#messenger .msg-log .msg-demo-voice[data-message-key]', 'Дальше', () => visited.add('voice-received'));
    }
    if (!sources.photo || photoTransfer?.pending || photoTransfer?.done && activePhoneApp === 'photos') {
      if (photoTransfer?.done && find('[data-photo-open-chat]')) {
        return step(5, 'photo-done', 'Шпаргалка отправлена', 'Фото уже у бота. Открой чат кнопкой ниже или вернись на рабочий стол и зайди в Telegram.', '[data-photo-open-chat]', 'Открыть чат');
      }
      return photoStep();
    }
    const answerIndex = messages.findLastIndex(message => completeSources(message.answer));
    if (answerIndex === -1) {
      const enter = chat(6, demoBot, 'Задаю вопрос', 'Все четыре материала на месте. Теперь спрошу, как из них собрать ролик.');
      if (enter) return enter;
      if (botReplies.some(reply => completeSources(reply.answer))) {
        return step(6, 'answer-wait', 'Жду ответ', '«Собрано» составляет ответ на основе присланных материалов и подбирает нужные фрагменты и цитаты.', '.bot-typing:not([hidden])');
      }
      return typeStep(6, 'question', 'Задаю вопрос', 'Спрошу «Как создать короткое видео с помощью ИИ-агента?» и отправлю сообщение.', question, 'Вставить вопрос', text => /[?？]/u.test(text));
    }
    if (!visited.has('plan')) return sourceStep(answerIndex);
    if (messages.some(message => message.media?.src === closingPhoto.src)) {
      return step(8, 'done', 'Всё собрано!', 'Теперь у меня есть план ролика и четыре источника под рукой. Нажми «Завершить», чтобы скрыть подсказки. Их можно снова включить в любой момент кнопкой с лампочкой.', '.msg-message-photo img[alt*="Контур"]', 'Завершить', () => toggle(false));
    }
    if (botReplies.some(reply => reply.farewell)) {
      return step(8, 'goodbye-wait', 'Жду финальное сообщение', 'Посмотрим, что он на это ответит.', '.bot-typing:not([hidden])');
    }
    return chat(8, demoBot, 'Говорю спасибо', 'Я получил план ролика и могу вернуться к любому источнику.')
      || typeStep(8, 'thanks', 'Говорю спасибо', 'Поблагодари бота за помощь. Отправь ему «Спасибо!». Думаю, ему будет приятно.', 'Спасибо!', 'Вставить «Спасибо!»',
        text => /^(?:(?:большое|огромное)\s+)?спасибо(?:[^\p{L}]|$)/iu.test(text));
  }

  function positionHighlight(target) {
    if (!target) {
      highlight.hidden = true;
      return;
    }
    const box = target.getBoundingClientRect();
    const bounds = phoneShell.getBoundingClientRect();
    const browser = window.visualViewport;
    let top = Math.max(box.top, bounds.top, browser?.offsetTop || 0);
    let left = Math.max(box.left, bounds.left, 0);
    let bottom = Math.min(box.bottom, bounds.bottom, (browser?.height || innerHeight) + (browser?.offsetTop || 0));
    if (mobileLayout.matches) bottom = Math.min(bottom, panel.getBoundingClientRect().top);
    let right = Math.min(box.right, bounds.right, innerWidth);
    for (let parent = target.parentElement; parent && parent !== phoneShell; parent = parent.parentElement) {
      const { overflowX, overflowY } = getComputedStyle(parent);
      if (overflowX === 'visible' && overflowY === 'visible') continue;
      const clip = parent.getBoundingClientRect();
      if (overflowY !== 'visible') {
        top = Math.max(top, clip.top);
        bottom = Math.min(bottom, clip.bottom);
      }
      if (overflowX !== 'visible') {
        left = Math.max(left, clip.left);
        right = Math.min(right, clip.right);
      }
    }
    if (bottom - top < 8 || right - left < 8) {
      highlight.hidden = true;
      return;
    }
    highlight.style.cssText = `top:${top}px;left:${left}px;width:${right - left}px;height:${bottom - top}px`;
    const isSend = target.matches(send);
    const isComposer = target.matches(composerField);
    highlight.classList.toggle('demo-tour-target-pill', isComposer || isSend);
    highlight.dataset.arrow = isSend ? (bounds.right - right >= 44 ? 'right' : 'top')
      : isComposer || target.matches('[data-ig-copy]') ? 'top'
      : left >= 48 ? 'left' : innerWidth - right >= 48 ? 'right' : 'top';
    highlight.hidden = false;
  }

  function captureStep(key) {
    return {
      key,
      phoneApp: activePhoneApp,
      switcher: !phoneSwitcher.hidden,
      recents: recentPhoneApps.map(id => [id, phoneApps.get(id).snapshot]),
      messenger: { ...model, savedScroll: { ...model.savedScroll } },
      unread: threads.map(thread => thread.unread),
      logScroll: find('.msg-log')?.scrollTop,
      conversation: activeConversation?.snapshotDraft(),
      history: [...conversationHistory].map(([id, messages]) => [id, [...messages]]),
      drafts: [...conversationDrafts],
      pending: [...pendingBotMessages],
      replies: snapshotBotReplies(),
      instagram: { ...ig, feedY: instagram.querySelector('.ig-feed-scroll')?.scrollTop ?? ig.feedY, sheet: ig.sheet?.reel },
      reelTime: instagram.querySelector('.ig-reel:not([inert]) video')?.currentTime || 0,
      reelThread: returnToChat,
      photos: {
        index: photoIndex, panel: photoPanel, section: photoSection, selecting: photoSelecting,
        position: find('.photos-grid')?.scrollTop ?? photoGridPosition, search: photoSearch, caption: photoCaption, recipientSearch: photoRecipientSearch,
        transfer: photoTransfer?.pending ? null : photoTransfer,
        selected: [...selectedPhotos], recipients: [...photoRecipients]
      },
      visited: [...visited],
      copiedReel,
      guideRequested
    };
  }

  function restoreStep(saved) {
    attachmentRequest?.abort();
    attachmentRequest = null;
    attachStatus = '';
    closeConversation();
    showPhoneApp();
    closeIgShare();
    photoTransfer?.controller.abort();

    visited.clear();
    saved.visited.forEach(key => visited.add(key));
    copiedReel = saved.copiedReel;
    guideRequested = saved.guideRequested;
    conversationHistory.clear();
    saved.history.forEach(([id, messages]) => conversationHistory.set(id, [...messages]));
    conversationDrafts.clear();
    saved.drafts.forEach(([id, draft]) => conversationDrafts.set(id, draft));
    pendingBotMessages.splice(0, pendingBotMessages.length, ...saved.pending);
    restoreBotReplies(saved.replies);

    Object.assign(model, saved.messenger, { savedScroll: { ...saved.messenger.savedScroll } });
    threads.forEach((thread, index) => { thread.unread = saved.unread[index]; });
    Object.assign(ig, saved.instagram, { sheet: null });
    returnToChat = saved.reelThread;
    reelCue = saved.reelTime;

    const photos = saved.photos;
    photoIndex = photos.index;
    photoPanel = photos.panel;
    photoSection = photos.section;
    photoSelecting = photos.selecting;
    photoGridPosition = photos.position;
    photoSearch = photos.search;
    photoCaption = photos.caption;
    photoRecipientSearch = photos.recipientSearch;
    photoTransfer = photos.transfer;
    selectedPhotos.clear();
    photoRecipients.clear();
    photos.selected.forEach(index => selectedPhotos.add(index));
    photos.recipients.forEach(id => photoRecipients.add(id));

    render();
    photosApp.replaceChildren();
    showPhoneApp(saved.phoneApp);
    renderPhotos();
    renderInstagram();
    if (saved.phoneApp === 'instagram' && saved.instagram.sheet) openIgShare(saved.instagram.sheet);
    recentPhoneApps = saved.recents.map(([id]) => id);
    saved.recents.forEach(([id, snapshot]) => { phoneApps.get(id).snapshot = snapshot; });
    if (saved.switcher) openPhoneSwitcher();

    if (saved.conversation) activeConversation?.restoreDraft(saved.conversation);
    if (saved.logScroll !== undefined) activeConversation?.restoreScroll(saved.logScroll);
    if (['voice-forward', 'voice-recipient', 'voice-confirm'].includes(saved.key)) openVoiceMenu();
    if (['voice-recipient', 'voice-confirm'].includes(saved.key)) click(forward);
    if (saved.key === 'voice-confirm') {
      click('[data-forward-pick]');
      click(voiceRecipient);
    }
    if (['source-listen', 'source-close-voice'].includes(saved.key)) click('[data-bot-voice]');
    if (saved.key === 'source-pdf-modal') showGuideExcerpt();
    if (saved.key === 'source-photo-modal') {
      const photo = find('[data-bot-photo]');
      if (photo) showBotPhoto(photo);
    }
  }

  function targetIsMoving(target) {
    for (let element = target; element; element = element.parentElement) {
      if (element.getAnimations().some(animation => animation.playState === 'running' &&
        animation.effect?.getKeyframes().some(keyframe => ['transform', 'translate', 'scale', 'height', 'width', 'top', 'left', 'bottom', 'right'].some(property => property in keyframe)))) return true;
      if (element === phoneShell) break;
    }
    return false;
  }

  function paint() {
    frame = 0;
    if (!active) return;
    const next = nextStep();
    const previousKey = current?.key;
    if (next.key !== checkpoints.at(-1)?.key && next.label && next.key !== 'done' && next.key !== 'photo-retry') {
      checkpoints.push(captureStep(next.key));
    }
    back.disabled = checkpoints.length <= (next.key === checkpoints.at(-1)?.key ? 1 : 0);
    const changed = previousKey !== next.key || current?.label !== next.label || current?.body !== next.body;
    current = next;
    if (changed) {
      progress.textContent = `${next.number} / ${total}`;
      title.textContent = next.heading;
      copy.textContent = next.body;
      action.hidden = !next.label;
      action.disabled = next.key === 'pdf-attach' && attachStatus === 'loading';
      action.querySelector('span').textContent = next.label;
    }
    if (stackedLayout.matches && !mobileLayout.matches) {
      const inset = Math.ceil(phoneShell.getBoundingClientRect().top + scrollY) + 16;
      const value = `${inset}px`;
      if (phoneStage.style.getPropertyValue('--tour-phone-inset') !== value) {
        phoneStage.style.setProperty('--tour-phone-inset', value);
      }
    }
    const target = find(next.target);
    const moving = targetIsMoving(target);
    if (changed || target !== highlighted || (trackedMotion && !moving)) reveal(target);
    highlighted = target;
    trackedMotion = moving;
    positionHighlight(target);
    if (moving) schedule();
  }

  function schedule() {
    if (active && !frame) frame = requestAnimationFrame(paint);
  }

  function toggle(open) {
    active = open;
    document.body.classList.toggle('tour-active', open);
    if (open) document.body.classList.add('onboarding-dismissed');
    panel.hidden = !open;
    highlight.hidden = true;
    current = highlighted = null;
    const label = open ? 'Скрыть подсказки' : 'Включить подсказки';
    document.querySelectorAll('[data-tour-toggle][aria-controls]').forEach(button => button.setAttribute('aria-expanded', String(open)));
    toolbarToggle.setAttribute('aria-label', label);
    toolbarToggle.title = label;
    if (open) {
      if (mobileLayout.matches) window.scrollTo(0, 0);
      paint();
      title.focus({ preventScroll: true });
      if (!mobileLayout.matches && panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ block: 'start' });
    } else {
      toolbarToggle.focus({ preventScroll: true });
      if (mobileLayout.matches) phoneStage.scrollIntoView({ block: 'start' });
    }
  }

  if (activePhoneApp) document.body.classList.add('onboarding-dismissed');
  document.querySelectorAll('[data-onboarding-close]').forEach(button => button.addEventListener('click', () => {
    document.body.classList.add(`onboarding-${button.dataset.onboardingClose}-dismissed`);
    toolbarToggle.focus({ preventScroll: true });
  }));
  document.querySelectorAll('[data-tour-toggle]').forEach(button => button.addEventListener('click', () => toggle(!active)));
  back.addEventListener('click', () => {
    if (current?.key === checkpoints.at(-1)?.key) checkpoints.pop();
    const previous = checkpoints.at(-1);
    if (!previous) return;
    restoreStep(previous);
    paint();
    title.focus({ preventScroll: true });
  });
  restart.addEventListener('click', () => {
    const url = new URL(location.href);
    url.searchParams.delete('reel');
    url.searchParams.delete('t');
    url.searchParams.set('tour', 'restart');
    location.replace(url);
  });
  action.addEventListener('click', () => {
    current?.run();
    schedule();
  });
  document.addEventListener('click', event => {
    if (!active) return;
    if (current?.key === 'voice-received' && event.target.closest('.phone-system-bar, [data-phone-desktop]')) visited.add('voice-received');
    if (event.target.closest('[data-ig-copy]') && ig.sheet) copiedReel = reelLink(ig.sheet.reel);
    if (event.target.closest(sourceCard + '[data-chat-reel]')) visited.add('reel');
    if (event.target.closest('[data-bot-guide]')) visited.add('pdf');
    if (event.target.closest('.bot-voice-extra [data-play-cue]')) visited.add('voice');
    if (event.target.closest('[data-bot-photo]')) visited.add('photo');
    schedule();
  }, true);
  phoneShell.addEventListener('input', schedule);
  phoneShell.addEventListener('load', schedule, true);
  for (const event of ['animationstart', 'animationend', 'transitionrun', 'transitionend']) {
    phoneShell.addEventListener(event, schedule);
  }
  document.addEventListener('scroll', schedule, { capture: true, passive: true });
  window.addEventListener('resize', schedule);
  window.visualViewport?.addEventListener('resize', schedule);
  const layoutObserver = new ResizeObserver(schedule);
  layoutObserver.observe(phoneShell);
  layoutObserver.observe(panel);
  new MutationObserver(schedule).observe(phoneShell, { subtree: true, childList: true, attributes: true });

  const url = new URL(location.href);
  if (url.searchParams.get('tour') === 'restart') {
    url.searchParams.delete('tour');
    history.replaceState(history.state, '', url);
    toggle(true);
  }
})();
