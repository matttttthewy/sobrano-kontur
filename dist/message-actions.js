'use strict';

const messageViewState = new Map();
const quickReactions = ['🍓', '💞', '❤️', '😢', '😍', '🔥', '🤗'];

function bindMessageActions({ thread, log, form, setReply }) {
  const state = messageViewState.get(thread.id) || { hidden: new Set(), reactions: new Map(), pinned: null };
  messageViewState.set(thread.id, state);
  const entries = new Map();
  const picked = new Set();
  const events = new AbortController();
  const options = { signal: events.signal };
  const chat = log.closest('.msg-chat');
  let overlay = null;
  let toolbar = null;
  let toast = null;
  let toastTimer;
  let press;
  let blockTap = false;

  function from(entry) {
    return entry.message.forwardedFrom || entry.message.sender || (entry.message.sent ? 'Вы' : thread.name);
  }

  function dismiss() {
    if (!overlay) return;
    const returnFocus = overlay.returnFocus;
    overlay.remove();
    overlay = null;
    returnFocus?.focus({ preventScroll: true });
  }

  function layer(className, label, returnFocus) {
    dismiss();
    overlay = document.createElement('div');
    overlay.className = className;
    overlay.returnFocus = returnFocus;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', label);
    phoneMessenger.append(overlay);
    return overlay;
  }

  function paintEntry(entry) {
    entry.bubble.hidden = state.hidden.has(entry.key);
    entry.bubble.classList.toggle('msg-marked', picked.has(entry.key));
    entry.bubble.querySelector('.msg-bubble-reaction')?.remove();
    const reaction = state.reactions.get(entry.key);
    if (reaction) {
      const marker = document.createElement('span');
      marker.className = 'msg-bubble-reaction';
      marker.textContent = reaction;
      entry.bubble.append(marker);
    }
  }

  function updatePin() {
    chat.querySelector('.msg-pinned-strip')?.remove();
    const entry = entries.get(state.pinned);
    if (!entry || entry.bubble.hidden) return;
    const button = document.createElement('button');
    button.className = 'msg-pinned-strip glass';
    button.type = 'button';
    button.innerHTML = `${icon('pin')}<span><strong>Закреплённое сообщение</strong><small>${escapeHtml(messageSummary(entry.message))}</small></span>`;
    button.addEventListener('click', () => entry.bubble.scrollIntoView({ block: 'center', behavior: 'smooth' }));
    log.before(button);
  }

  function updateSelection() {
    toolbar?.remove();
    toolbar = null;
    chat.classList.toggle('msg-selecting', picked.size > 0);
    if (!picked.size) return;
    toolbar = document.createElement('div');
    toolbar.className = 'msg-selection-bar glass';
    toolbar.innerHTML = `<button type="button" aria-label="Снять выделение">${icon('close')}</button><span>Выбрано: ${picked.size}</span><button type="button" aria-label="Переслать выбранное">${icon('forward')}</button>`;
    const [cancel, forward] = toolbar.querySelectorAll('button');
    cancel.addEventListener('click', clearSelection);
    forward.addEventListener('click', () => openForward([...picked].map(key => entries.get(key)), forward));
    form.before(toolbar);
  }

  function clearSelection() {
    const keys = [...picked];
    picked.clear();
    keys.forEach(key => paintEntry(entries.get(key)));
    updateSelection();
  }

  function toggleSelection(entry) {
    if (picked.has(entry.key)) picked.delete(entry.key);
    else picked.add(entry.key);
    paintEntry(entry);
    updateSelection();
  }

  function notifyForward(destinations) {
    toast?.remove();
    clearTimeout(toastTimer);
    toast = document.createElement('div');
    toast.className = 'msg-forward-toast';
    toast.setAttribute('role', 'status');
    if (destinations.length === 1) {
      const destination = destinations[0];
      toast.innerHTML = `${icon(destination.id === 'saved' ? 'bookmark' : 'forward')}<span>Переслано в <button type="button">${destination.name}</button>.</span>`;
      toast.querySelector('button').addEventListener('click', () => {
        model.section = 'chats';
        model.folder = 'all';
        model.query = '';
        model.thread = destination;
        render();
      });
    } else {
      toast.innerHTML = `${icon('forward')}<span>Переслано в чаты: ${destinations.length}</span>`;
    }
    chat.append(toast);
    toastTimer = setTimeout(() => toast?.remove(), 5000);
  }

  function openForward(messages, returnFocus) {
    const dialog = layer('msg-forward-layer', 'Переслать', returnFocus);
    dialog.innerHTML = `<div class="msg-forward-sheet">
      <header class="msg-forward-head">${glassButton('close', 'Закрыть пересылку', 'data-close-forward')}
        <h2>Переслать</h2><button class="glass msg-forward-pick" data-forward-pick>Выбрать</button></header>
      <div class="msg-forward-search"><label class="msg-search">${icon('search')}<input type="search" aria-label="Поиск получателя" placeholder="Поиск"></label></div>
      <div class="msg-forward-folders msg-folders glass" aria-label="Папки получателей"></div>
      <div class="msg-forward-list"></div>
      <footer class="msg-forward-foot"><div class="msg-segment glass"><button data-forward-mode="chats" aria-pressed="true">Чаты</button><button data-forward-mode="contacts" aria-pressed="false">Контакты</button></div>
        <button type="button" class="msg-forward-submit" data-submit-forward hidden>Переслать</button></footer>
    </div>`;
    const list = dialog.querySelector('.msg-forward-list');
    const searchField = dialog.querySelector('input');
    const rail = dialog.querySelector('.msg-forward-folders');
    const submit = dialog.querySelector('[data-submit-forward]');
    const recipients = new Set();
    let folder = 'all';
    let mode = 'chats';
    let multiple = false;
    let sending = false;

    function updateList() {
      const query = searchField.value.trim().toLocaleLowerCase('ru');
      const results = threads.filter(candidate => {
        if (candidate.id === thread.id) return false;
        if (mode === 'contacts' && !candidate.folders.includes('personal')) return false;
        if (mode === 'chats' && !isInFolder(candidate, folder)) return false;
        return candidate.name.toLocaleLowerCase('ru').includes(query);
      });
      rail.hidden = mode === 'contacts';
      rail.innerHTML = folders.map(([id, name]) => `<button aria-pressed="${id === folder}" data-forward-folder="${id}">${name}</button>`).join('');
      list.innerHTML = results.map(candidate => {
        const summary = conversationPreview(candidate.id)?.text || candidate.preview || 'Бот';
        return `<button type="button" class="msg-forward-recipient" data-forward-to="${candidate.id}"${multiple ? ` aria-pressed="${recipients.has(candidate.id)}"` : ''}>
          ${avatar(candidate)}<span><strong>${candidate.name}</strong><small>${escapeHtml(summary)}</small></span>${recipients.has(candidate.id) ? icon('select', 'selected') : ''}</button>`;
      }).join('') || '<p class="msg-empty">Ничего не найдено</p>';
      submit.hidden = !multiple;
      submit.disabled = recipients.size === 0 || sending;
    }

    function forwardTo(ids) {
      if (sending || !ids.length) return;
      sending = true;
      const destinations = ids.map(id => threads.find(candidate => candidate.id === id));
      dismiss();
      clearSelection();
      const allCopies = destinations.flatMap(destination => messages.map(entry => ({
        threadId: destination.id,
        text: entry.message.text || '',
        media: entry.message.media || null,
        forwardedFrom: from(entry),
        date: Date.now()
      })));
      deliverConversationMessages(allCopies);
      if (ids.length === 1 && ids[0] === 'sobrano' && messages.some(entry => ['voice', 'demo-voice'].includes(entry.message.media?.type))) {
        openMessengerThread('sobrano');
        return;
      }
      if (chat.isConnected && !phoneMessenger.hidden) notifyForward(destinations);
    }

    dialog.addEventListener('click', event => {
      if (event.target === dialog) return dismiss();
      const button = event.target.closest('button');
      if (!button) return;
      if (button.hasAttribute('data-close-forward')) return dismiss();
      if (button.hasAttribute('data-forward-pick')) {
        multiple = !multiple;
        if (!multiple) recipients.clear();
        button.textContent = multiple ? 'Готово' : 'Выбрать';
      }
      if (button.dataset.forwardFolder) {
        folder = button.dataset.forwardFolder;
        list.scrollTop = 0;
      }
      if (button.dataset.forwardMode) {
        mode = button.dataset.forwardMode;
        dialog.querySelectorAll('[data-forward-mode]').forEach(tab => tab.setAttribute('aria-pressed', String(tab === button)));
        list.scrollTop = 0;
      }
      const id = button.dataset.forwardTo;
      if (id) {
        if (!multiple) { void forwardTo([id]); return; }
        if (recipients.has(id)) recipients.delete(id);
        else recipients.add(id);
      }
      if (button.hasAttribute('data-submit-forward')) { void forwardTo([...recipients]); return; }
      updateList();
      if (id) list.querySelector(`[data-forward-to="${id}"]`)?.focus({ preventScroll: true });
    });
    searchField.addEventListener('input', () => { list.scrollTop = 0; updateList(); });
    updateList();
    dialog.querySelector('[data-close-forward]').focus({ preventScroll: true });
  }

  function confirmDelete(entry) {
    const dialog = layer('msg-context-layer', 'Удалить сообщение?', entry.bubble);
    dialog.innerHTML = '<div class="msg-delete-panel glass"><strong>Удалить сообщение?</strong><button type="button" data-cancel>Отмена</button><button type="button" data-delete>Удалить</button></div>';
    dialog.querySelector('[data-cancel]').focus();
    dialog.addEventListener('click', event => {
      if (event.target.closest('[data-delete]')) {
        state.hidden.add(entry.key);
        entry.bubble.querySelector('audio')?.pause();
        if (state.pinned === entry.key) state.pinned = null;
        if (picked.has(entry.key)) toggleSelection(entry);
        paintEntry(entry);
        updatePin();
      }
      if (event.target === dialog || event.target.closest('button')) dismiss();
    });
  }

  function openMenu(entry) {
    const rect = entry.bubble.getBoundingClientRect();
    const bounds = phoneMessenger.getBoundingClientRect();
    const isPinned = state.pinned === entry.key;
    const dialog = layer('msg-context-layer', 'Действия с сообщением', entry.bubble);
    const menu = document.createElement('div');
    menu.className = 'msg-context-content';
    const preview = entry.bubble.cloneNode(true);
    preview.inert = true;
    preview.setAttribute('aria-hidden', 'true');
    preview.querySelector('audio')?.remove();
    const reactions = document.createElement('div');
    reactions.className = 'msg-context-reactions glass';
    reactions.innerHTML = quickReactions.map(emoji => `<button type="button" data-reaction="${emoji}" aria-label="Реакция ${emoji}">${emoji}</button>`).join('');
    const actions = document.createElement('div');
    actions.className = 'msg-context-actions glass';
    actions.innerHTML = [
      ['reply', 'Ответить', 'reply'], ['pin', isPinned ? 'Открепить' : 'Закрепить', 'pin'],
      ['forward', 'Переслать', 'forward'], ['delete', 'Удалить', 'trash'], ['select', 'Выбрать', 'select']
    ].map(([name, label, pictogram]) => `<button type="button" data-message-action="${name}">${icon(pictogram)}<span>${label}</span></button>`).join('');
    menu.append(reactions, preview, actions);
    dialog.append(menu);
    const width = Math.min(Math.max(rect.width, bounds.width * .79), bounds.width - 16);
    menu.style.width = `${width}px`;
    menu.style.left = `${Math.max(8, Math.min(rect.left - bounds.left, bounds.width - width - 8))}px`;
    const top = rect.top - bounds.top - reactions.offsetHeight - 6;
    menu.style.top = `${Math.max(14, Math.min(top, bounds.height - menu.offsetHeight - 12))}px`;
    actions.querySelector('[data-message-action="forward"]').focus({ preventScroll: true });
    dialog.addEventListener('click', event => {
      if (event.target === dialog) return dismiss();
      const button = event.target.closest('button');
      if (!button) return;
      if (button.dataset.reaction) {
        if (state.reactions.get(entry.key) === button.dataset.reaction) state.reactions.delete(entry.key);
        else state.reactions.set(entry.key, button.dataset.reaction);
        paintEntry(entry);
        return dismiss();
      }
      const action = button.dataset.messageAction;
      if (action === 'forward') return openForward([entry], entry.bubble);
      if (action === 'delete') return confirmDelete(entry);
      dismiss();
      if (action === 'reply') setReply({ from: from(entry), summary: messageSummary(entry.message) });
      if (action === 'pin') {
        state.pinned = isPinned ? null : entry.key;
        updatePin();
      }
      if (action === 'select') toggleSelection(entry);
    });
  }

  function entryAt(event) {
    const bubble = event.target.closest('[data-message-key]');
    return bubble && entries.get(bubble.dataset.messageKey);
  }

  function clearPress() {
    if (press) clearTimeout(press.timer);
    press = null;
  }

  log.addEventListener('contextmenu', event => {
    const entry = entryAt(event);
    if (!entry) return;
    event.preventDefault();
    clearPress();
    if (!overlay) openMenu(entry);
  }, options);
  log.addEventListener('pointerdown', event => {
    clearPress();
    blockTap = false;
    if (event.pointerType === 'mouse') return;
    const entry = entryAt(event);
    if (!entry) return;
    press = { x: event.clientX, y: event.clientY, timer: setTimeout(() => {
      press = null;
      blockTap = true;
      openMenu(entry);
    }, 470) };
  }, options);
  log.addEventListener('pointermove', event => {
    if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10) clearPress();
  }, options);
  for (const event of ['pointerup', 'pointercancel', 'scroll']) log.addEventListener(event, clearPress, options);
  log.addEventListener('click', event => {
    if (blockTap || (picked.size && entryAt(event))) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!blockTap) toggleSelection(entryAt(event));
      blockTap = false;
    }
  }, { ...options, capture: true });
  phoneMessenger.addEventListener('keydown', event => {
    if (event.key === 'Escape' && (overlay || picked.size)) {
      event.preventDefault();
      event.stopPropagation();
      if (overlay) dismiss();
      else clearSelection();
      return;
    }
    if (overlay && event.key === 'Tab') {
      const controls = [...overlay.querySelectorAll('button:not(:disabled), input')].filter(node => node.offsetWidth && !node.closest('[inert]'));
      if (!controls.length) return;
      const at = controls.indexOf(document.activeElement);
      if (at === -1 || (event.shiftKey ? at === 0 : at === controls.length - 1)) {
        event.preventDefault();
        controls[event.shiftKey ? controls.length - 1 : 0].focus();
      }
    }
    if ((event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) && entryAt(event)) {
      event.preventDefault();
      openMenu(entryAt(event));
    }
  }, options);

  return {
    register(bubble, message, key) {
      bubble.dataset.messageKey = key;
      bubble.tabIndex = 0;
      const entry = { bubble, message, key };
      entries.set(key, entry);
      paintEntry(entry);
      if (state.pinned === key) updatePin();
    },
    dispose() {
      events.abort();
      clearPress();
      clearTimeout(toastTimer);
      overlay?.remove();
    }
  };
}
