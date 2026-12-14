/* =========================================================
   «Пятница бар» — clickable game-screen prototype
   ========================================================= */
(() => {
  'use strict';

  const stage = document.getElementById('stage');
  const input = document.getElementById('chatInput');
  const chat = document.getElementById('chat');

  // null — место диджея свободно; 'oksana' | 'you' | 'anna' | 'vlad' | 'olga'.
  let djPresent = 'oksana';

  /* ---------- Stage fit ---------- */
  const layout = document.getElementById('layout');
  const coarsePointer = window.matchMedia('(pointer: coarse)');

  function fitStage() {
    const root = document.documentElement;
    const vw = root.clientWidth || window.innerWidth;
    const vh = root.clientHeight || window.innerHeight;
    // Phones and tablets get the game alone, edge to edge. Narrow desktop
    // windows keep the stacked layout with the intro panel below.
    const isMobile = coarsePointer.matches || vw <= 600;
    const stacked = !isMobile && vw <= 760;
    root.classList.toggle('is-mobile', isMobile);
    root.classList.toggle('is-stacked', stacked);

    if (isMobile) {
      const fit = Math.min(vw / 1080, vh / 2340);
      const cover = Math.max(vw / 1080, vh / 2340);
      // Most phones are almost exactly the stage's 1080×2340 shape: fill the
      // screen edge to edge and crop the few leftover background pixels.
      // Screens that are far from that shape (tablets, landscape) letterbox.
      const cropX = 1080 * cover - vw;
      const cropY = 2340 * cover - vh;
      const s = Math.max(0.05, Math.min(1, cropX <= 24 && cropY <= 24 ? cover : fit));

      layout.style.setProperty('--s', s);
      layout.style.setProperty('--gap', '0px');
      layout.style.setProperty('--panel-w', '0px');
      layout.style.setProperty('--pad', '0px');
      // When the phone screen is not the same shape as the stage (tablet,
      // landscape) the leftover space is letterboxed, so keep the framed look.
      root.classList.toggle('is-framed', 1080 * s < vw - 1 || 2340 * s < vh - 1);
      return;
    }
    root.classList.remove('is-framed');

    if (stacked) {
      const pad = 18;
      const availableW = vw - pad * 2;
      const availableH = Math.max(360, vh * 0.78) - pad * 2;
      const scale = Math.min(availableW / 1080, availableH / 2340);
      const s = Math.max(0.12, Math.min(1, scale));

      layout.style.setProperty('--s', s);
      layout.style.setProperty('--gap', '28px');
      layout.style.setProperty('--panel-w', '100%');
      layout.style.setProperty('--pad', pad + 'px');
      return;
    }

    const pad = Math.max(16, Math.min(40, vw * 0.03));
    const gap = Math.max(48, Math.min(88, vw * 0.05));
    const panelW = Math.max(300, Math.min(440, vw * 0.34));
    const availableW = vw - pad * 2 - gap - panelW;
    const availableH = vh - pad * 2;
    const scale = Math.min(availableW / 1080, availableH / 2340);
    const s = Math.max(0.12, Math.min(1, scale));

    layout.style.setProperty('--s', s);
    layout.style.setProperty('--gap', gap + 'px');
    layout.style.setProperty('--panel-w', panelW + 'px');
    layout.style.setProperty('--pad', pad + 'px');
  }
  fitStage();
  window.addEventListener('resize', fitStage);
  window.addEventListener('orientationchange', fitStage);
  if (coarsePointer.addEventListener) {
    coarsePointer.addEventListener('change', fitStage);
  }

  /* ---------- Random room ---------- */
  const ROOMS = [
    { file: 'assets/bg.jpg', name: 'Неоновая столица' },
    { file: 'assets/bg2.jpg', name: 'Пятница бар' },
    { file: 'assets/bg3.jpg', name: 'Гангста вечеринка' },
    { file: 'assets/bg4.jpg', name: 'Тропический бит' },
    { file: 'assets/bg5.jpg', name: 'Восточный вайб' }
  ];

  const roomTitleEl = document.getElementById('roomTitle');
  const bgEl = document.querySelector('.bg');

  function fitRoomTitle() {
    roomTitleEl.style.fontSize = '100px';
    roomTitleEl.style.lineHeight = '70px';
    const spans = Array.from(roomTitleEl.children);
    const scale = stage.getBoundingClientRect().width / 1080 || 1;
    const widest = () => Math.max(...spans.map((el) => el.getBoundingClientRect().width / scale));

    let size = 100;
    while (widest() > 480 && size > 64) {
      size -= 2;
      roomTitleEl.style.fontSize = size + 'px';
      roomTitleEl.style.lineHeight = Math.round(size * 0.7) + 'px';
    }
  }

  function applyRoom(room) {
    const [first, ...rest] = room.name.split(' ');
    roomTitleEl.children[0].textContent = first;
    roomTitleEl.children[1].textContent = rest.join(' ');
    roomTitleEl.setAttribute('aria-label', room.name);
    document.title = room.name + ' — прототип';

    const preload = new Image();
    const snapshot = bgEl.getAttribute('src');
    const reveal = () => {
      if (snapshot === room.file) {
        bgEl.classList.add('is-ready');
        return;
      }
      bgEl.classList.remove('is-ready');
      bgEl.src = room.file;
      requestAnimationFrame(() => bgEl.classList.add('is-ready'));
    };

    preload.onload = reveal;
    preload.onerror = reveal;
    preload.src = room.file;
    if (preload.complete) reveal();

    fitRoomTitle();
  }

  function pickRoom() {
    const forced = /^#room([1-5])$/.exec(location.hash);
    if (forced) return ROOMS[Number(forced[1]) - 1];
    return ROOMS[Math.floor(Math.random() * ROOMS.length)];
  }

  applyRoom(pickRoom());
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(fitRoomTitle);
  }

  /* ---------- Chat model ---------- */
  const PLAYERS = {
    anna: { name: 'Anna_Star', color: '#97c9fc' },
    vlad: { name: 'Vlad_K', color: '#97c9fc' },
    olga: { name: 'Olga_Pro', color: '#f878f3' },
    oksana: { name: 'Оксана', color: '#9af572' },
    user: { name: 'Вы', color: '#ffd166', user: true }
  };

  const MENTION_COLORS = {
    anna: '#97c9fc',
    vlad: '#97c9fc',
    olga: '#f878f3',
    oksana: '#9af572',
    user: '#ffd166'
  };

  // The (DJ) tag belongs to whoever is sitting behind the console right now,
  // so all chat messages are re-labelled when the seat changes hands.
  function authorSeatKey(key) {
    if (key === 'user') return 'you';
    return key;
  }

  function isDjAuthor(key) {
    return Boolean(djPresent) && authorSeatKey(key) === djPresent;
  }

  // Chat key of whoever is behind the console (the player is 'user' in chat).
  function currentDjPlayerKey() {
    if (!djPresent) return null;
    return djPresent === 'you' ? 'user' : djPresent;
  }

  function authorLabel(key, mention) {
    const player = PLAYERS[key] || PLAYERS.anna;
    const onDj = isDjAuthor(key);
    return (onDj ? '🎧 ' : '') +
      player.name +
      (onDj ? ' (DJ)' : '') +
      (mention ? ' 💬 ' : '');
  }

  // A mention of the current DJ is marked exactly like their own messages.
  function mentionLabel(key) {
    const player = PLAYERS[key] || PLAYERS.anna;
    const onDj = isDjAuthor(key);
    return (onDj ? '🎧 ' : '') +
      player.name +
      (onDj ? ' (DJ)' : '');
  }

  let stickToBottom = true;

  function distanceFromBottom() {
    return chat.scrollHeight - chat.scrollTop - chat.clientHeight;
  }

  chat.addEventListener('scroll', () => {
    chat.classList.toggle('scrolled', chat.scrollTop > 8);
    stickToBottom = distanceFromBottom() < 56;
  }, { passive: true });

  function makeMessageRow(authorKey, mention, text, animate) {
    const author = PLAYERS[authorKey] || PLAYERS.anna;
    const onDj = isDjAuthor(authorKey);
    const row = document.createElement('div');
    row.className = 'msg-row' + (animate ? ' is-new' : '');
    row.dataset.author = authorKey;
    if (mention) row.dataset.mention = mention;

    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    if (onDj) bubble.classList.add('is-dj');
    if (author.user && !onDj) bubble.classList.add('is-user');

    const nameEl = document.createElement('div');
    nameEl.className = 'msg-name';

    const base = document.createElement('span');
    base.className = 'msg-author';
    base.style.color = author.color;
    base.textContent = authorLabel(authorKey, mention);
    nameEl.appendChild(base);

    if (mention && PLAYERS[mention]) {
      const m = document.createElement('span');
      m.className = 'mention';
      m.style.color = MENTION_COLORS[mention] || '#fff';
      m.textContent = mentionLabel(mention);
      nameEl.appendChild(m);
    }

    const textEl = document.createElement('div');
    textEl.className = 'msg-text';
    textEl.textContent = text;

    bubble.appendChild(nameEl);
    if (text) bubble.appendChild(textEl);
    row.appendChild(bubble);
    return row;
  }

  function scrollToBottom() {
    chat.scrollTop = chat.scrollHeight - chat.clientHeight;
    stickToBottom = true;
  }

  function addMessage(opts) {
    const {
      author = 'anna',
      mention = null,
      text = '',
      animate = true,
      forceScroll = false
    } = opts;

    const authorKey = PLAYERS[author] ? author : 'anna';
    // never let a message mention its own author in the header
    const safeMention = mention && mention !== authorKey ? mention : null;
    const wasStuck = stickToBottom || distanceFromBottom() < 56;
    const row = makeMessageRow(authorKey, safeMention, text, animate);
    chat.appendChild(row);

    while (chat.children.length > 80) {
      chat.removeChild(chat.firstElementChild);
    }

    if (wasStuck || forceScroll) {
      scrollToBottom();
    }
  }

  function refreshDjChat() {
    chat.querySelectorAll('.msg-row').forEach((row) => {
      const key = row.dataset.author;
      if (!key || !PLAYERS[key]) return;

      const player = PLAYERS[key];
      const mention = row.dataset.mention || null;
      const onDj = isDjAuthor(key);
      const bubble = row.querySelector('.bubble');

      if (bubble) {
        bubble.classList.toggle('is-dj', onDj);
        bubble.classList.toggle('is-user', Boolean(player.user) && !onDj);
      }

      const authorEl = row.querySelector('.msg-author');
      if (authorEl) authorEl.textContent = authorLabel(key, mention);

      const mentionEl = row.querySelector('.mention');
      if (mentionEl && mention && PLAYERS[mention]) {
        mentionEl.textContent = mentionLabel(mention);
      }
    });
  }

  /* Initial chat, exactly as on the design screen */
  const INITIAL_MESSAGES = [
    { author: 'anna', text: 'Уиии! Первая! Наконец-то дождалась любимую музыку 😍' },
    { author: 'vlad', mention: 'oksana', text: 'Здарова! Погромче давай!' },
    { author: 'olga', text: 'Всем привет! Только с работы, готова отрываться 💃' },
    { author: 'oksana', mention: 'olga', text: 'Это новый ремикс, надеюсь, вам зайдет. Погнали! 🎧' },
    { author: 'vlad', mention: 'olga', text: 'Как отработала?' }
  ];

  INITIAL_MESSAGES.forEach((m) => {
    addMessage({ ...m, animate: false, forceScroll: false });
  });
  chat.scrollTop = chat.scrollHeight;

  /* ---------- Live chat ---------- */
  // `author: 'seat'` — line spoken by whoever is behind the console right now.
  // `toDj: true`     — the mention points at the current DJ.
  // `onlyGuest: true` — Оксана's lines for when she is NOT the DJ.
  const AUTO_MESSAGES = [
    { author: 'anna', text: 'Этот трек — просто космос 🚀' },
    { author: 'vlad', toDj: true, text: 'Погромче, DJ! 🔥' },
    { author: 'olga', text: 'Наконец-то пятница! 💃' },
    { author: 'anna', mention: 'olga', text: 'Ты сегодня зажигаешь! ✨' },
    { author: 'vlad', text: 'Кто идёт за коктейлями? 🍹' },
    { author: 'olga', mention: 'anna', text: 'Anna_Star, ты где? 💖' },
    { author: 'seat', mention: 'olga', text: 'Лови новый ремикс, Olga_Pro! 🎧' },
    { author: 'anna', text: 'Басы сегодня просто огонь 🔥' },
    { author: 'vlad', toDj: true, text: 'Диджей, ты лучший! 🎧' },
    { author: 'seat', text: 'Держим ритм, друзья! 🎵' },
    { author: 'olga', text: 'Этот ремикс — топ! 💯' },
    { author: 'anna', text: 'Танцую прямо у колонки 🔊' },
    { author: 'seat', mention: 'vlad', text: 'Vlad_K, следующий трек для тебя! 🔥' },
    { author: 'vlad', text: 'Ууух, погнали! 🚀' },
    { author: 'olga', text: 'Девочки, я на танцполе 💖' },
    { author: 'seat', text: 'Спасибо, что пришли! Сегодня будет жарко 🔥' },
    { author: 'anna', toDj: true, text: 'Ещё один трек, DJ! 🙌' },
    { author: 'vlad', text: 'Вот это я понимаю, вечер! 😎' },
    { author: 'olga', mention: 'vlad', text: 'Vlad_K, держи ритм! 🕺' },
    { author: 'seat', text: 'Следующий трек — премьера! 🎶' },
    // Оксана without the console talks like an ordinary guest
    { author: 'oksana', onlyGuest: true, text: 'Без пульта тоже весело — я на танцполе 💃' },
    { author: 'oksana', onlyGuest: true, text: 'Отдохну от вертушек, зажигайте сами 😎' },
    { author: 'oksana', onlyGuest: true, text: 'Кто угостит коктейлем? 🍹' },
    { author: 'oksana', onlyGuest: true, text: 'С танцпола музыка звучит совсем иначе 🎶' },
    { author: 'oksana', onlyGuest: true, text: 'Освободила пульт — теперь я просто гостья ✨' },
    { author: 'oksana', onlyGuest: true, toDj: true, text: 'Диджей сегодня задаёт жару! 🔥' }
  ];

  const REPLIES = [
    { author: 'anna', text: 'Согласна! 💯' },
    { author: 'anna', text: 'Красиво сказано 👏' },
    { author: 'vlad', text: 'Поддерживаю! 🔥' },
    { author: 'vlad', text: 'Вот это по-нашему! 😎' },
    { author: 'olga', text: 'Держи лайк 👍' },
    { author: 'olga', text: 'Присоединяйся к танцполу! 💃' },
    { author: 'seat', text: 'Принято! 🎧' },
    { author: 'seat', text: 'Спасибо за поддержку! 💚' },
    { author: 'oksana', onlyGuest: true, text: 'Спасибо! 💚' },
    { author: 'oksana', onlyGuest: true, text: 'Ой, приятно! ✨' }
  ];

  // Turns a template line into a real message for the current seat holder,
  // or returns null when the line does not fit the current room state.
  function resolveAutoMessage(template) {
    let authorKey = template.author;
    let mention = template.mention || null;

    if (template.author === 'seat') {
      if (!djPresent) return null;
      authorKey = currentDjPlayerKey();
    }

    if (template.toDj) {
      if (!djPresent) return null;
      mention = currentDjPlayerKey();
    }

    if (template.onlyGuest && isDjAuthor(authorKey)) return null;
    if (!PLAYERS[authorKey]) return null;
    // nobody addresses themselves in the chat header
    if (mention && mention === authorKey) return null;

    return { author: authorKey, mention, text: template.text };
  }

  let lastAutoText = '';
  let lastAutoAuthor = '';
  let autoTimer = null;
  let autoBag = [];
  let replyBag = [];

  function randomOf(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function shuffled(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function refillAutoBag() {
    autoBag = shuffled(AUTO_MESSAGES);
    if (autoBag.length > 1 && autoBag[0].text === lastAutoText) {
      [autoBag[0], autoBag[1]] = [autoBag[1], autoBag[0]];
    }
  }

  function pickAutoMessage() {
    for (let attempt = 0; attempt < 60; attempt += 1) {
      if (autoBag.length === 0) refillAutoBag();

      // avoid the same player (and the same text) posting twice in a row
      let idx = autoBag.findIndex((template) => {
        const m = resolveAutoMessage(template);
        return m && m.author !== lastAutoAuthor && m.text !== lastAutoText;
      });
      if (idx === -1) {
        idx = autoBag.findIndex((template) => Boolean(resolveAutoMessage(template)));
      }
      if (idx === -1) {
        // everything left is unsuitable for the current seat state
        autoBag = [];
        continue;
      }

      const [template] = autoBag.splice(idx, 1);
      const message = resolveAutoMessage(template);
      lastAutoText = message.text;
      lastAutoAuthor = message.author;
      return message;
    }

    return { author: 'anna', mention: null, text: 'Этот трек — просто космос 🚀' };
  }

  function pickReply() {
    for (let attempt = 0; attempt < 40; attempt += 1) {
      if (replyBag.length === 0) replyBag = shuffled(REPLIES);
      const message = resolveAutoMessage(replyBag.shift());
      if (message) return message;
    }
    return { author: 'anna', mention: null, text: 'Поддерживаю! 🔥' };
  }

  function scheduleAuto(delay) {
    clearTimeout(autoTimer);
    autoTimer = setTimeout(() => {
      if (!document.hidden) {
        const m = pickAutoMessage();
        addMessage({ ...m, animate: true });
      }
      scheduleAuto(3600 + Math.random() * 4300);
    }, delay);
  }

  function scheduleReply() {
    if (Math.random() > 0.82) return;
    const delay = 1100 + Math.random() * 2200;
    setTimeout(() => {
      if (document.hidden) return;
      const r = pickReply();
      addMessage({
        author: r.author,
        mention: r.mention || (Math.random() < 0.38 ? 'user' : null),
        text: r.text,
        animate: true
      });
    }, delay);
  }

  scheduleAuto(3800);

  /* ---------- @-mentions ---------- */
  const MENTION_ROSTER = [
    { key: 'anna', handle: 'Anna_Star' },
    { key: 'vlad', handle: 'Vlad_K' },
    { key: 'olga', handle: 'Olga_Pro' },
    { key: 'oksana', handle: 'Оксана' }
  ].map((player) => ({
    ...player,
    display: PLAYERS[player.key].name,
    color: MENTION_COLORS[player.key] || '#fff'
  }));

  const mentionPop = document.getElementById('mentionPop');
  let mentionState = null;
  let mentionActive = 0;

  function closeMentionPanel() {
    if (!mentionPop.classList.contains('open')) return;
    mentionPop.classList.remove('open');
    input.setAttribute('aria-expanded', 'false');
    mentionState = null;
  }

  function mentionContext() {
    const value = input.value;
    const caret = input.selectionStart == null ? value.length : input.selectionStart;
    const before = value.slice(0, caret);
    const at = before.lastIndexOf('@');
    if (at === -1) return null;

    const typed = before.slice(at + 1);
    if (/[\s@]/.test(typed)) return null;

    let end = at + 1;
    while (end < value.length && !/[\s@]/.test(value[end])) end += 1;

    return { at, end, typed };
  }

  function mentionMatches(typed) {
    const q = typed.toLowerCase();
    return MENTION_ROSTER.filter((player) => player.handle.toLowerCase().startsWith(q));
  }

  function setMentionActive(index) {
    const items = mentionPop.children;
    if (!items.length) return;
    mentionActive = (index + items.length) % items.length;
    for (let i = 0; i < items.length; i += 1) {
      const active = i === mentionActive;
      items[i].classList.toggle('active', active);
      items[i].setAttribute('aria-selected', active ? 'true' : 'false');
    }
  }

  function renderMentionPanel() {
    const ctx = mentionContext();
    if (!ctx) {
      closeMentionPanel();
      return;
    }

    const matches = mentionMatches(ctx.typed);
    if (!matches.length) {
      closeMentionPanel();
      return;
    }

    mentionState = { ...ctx, matches };
    mentionPop.textContent = '';

    matches.forEach((player, i) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'mention-item';
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', 'false');

      const dot = document.createElement('span');
      dot.className = 'mention-dot';
      dot.style.background = player.color;

      const name = document.createElement('span');
      name.className = 'mention-name';
      name.textContent = player.display;

      item.append(dot, name);
      item.addEventListener('mouseenter', () => setMentionActive(i));
      item.addEventListener('pointerdown', (e) => e.preventDefault());
      item.addEventListener('click', () => insertMention(i));
      mentionPop.appendChild(item);
    });

    mentionPop.classList.add('open');
    input.setAttribute('aria-expanded', 'true');
    setMentionActive(0);
  }

  function insertMention(index) {
    if (!mentionState) return;
    const player = mentionState.matches[index == null ? mentionActive : index];
    if (!player) return;

    const value = input.value;
    const before = value.slice(0, mentionState.at);
    const after = value.slice(mentionState.end);
    const inserted = '@' + player.handle + ' ';

    input.value = before + inserted + after;
    const caret = before.length + inserted.length;
    input.focus({ preventScroll: true });
    input.setSelectionRange(caret, caret);
    closeMentionPanel();
  }

  function findMentionedPlayer(text) {
    const lower = text.toLowerCase();
    let best = null;

    MENTION_ROSTER.forEach((player) => {
      const needle = '@' + player.handle.toLowerCase();
      let from = 0;
      while (from <= lower.length) {
        const idx = lower.indexOf(needle, from);
        if (idx === -1) return;
        const after = lower[idx + needle.length];
        if (!after || !/[a-zа-яё0-9_]/.test(after)) {
          if (!best || idx < best.idx) {
            best = { key: player.key, idx, end: idx + needle.length };
          }
          return;
        }
        from = idx + needle.length;
      }
    });

    if (!best) return { mention: null, text };

    let end = best.end;
    if (best.key === 'oksana' && text.slice(end, end + 5).toLowerCase() === ' (dj)') {
      end += 5;
    }

    const cleaned = (text.slice(0, best.idx) + text.slice(end))
      .replace(/\s{2,}/g, ' ')
      .replace(/\s+([,.!?;:…])/g, '$1')
      .trim();

    return { mention: best.key, text: cleaned };
  }

  input.addEventListener('input', renderMentionPanel);
  input.addEventListener('click', renderMentionPanel);
  input.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home' || e.key === 'End') {
      renderMentionPanel();
    }
  });
  input.addEventListener('blur', closeMentionPanel);

  /* ---------- Chat input ---------- */
  function sendUserMessage() {
    const raw = input.value.trim();
    if (!raw) {
      input.focus({ preventScroll: true });
      return;
    }
    const { mention, text } = findMentionedPlayer(raw);
    closeMentionPanel();
    addMessage({
      author: 'user',
      mention,
      text,
      animate: true,
      forceScroll: true
    });
    input.value = '';
    stickToBottom = true;
    scheduleReply();
    input.focus({ preventScroll: true });
  }

  document.querySelector('.send-btn').addEventListener('click', sendUserMessage);

  input.addEventListener('keydown', (e) => {
    if (mentionPop.classList.contains('open')) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setMentionActive(mentionActive + 1);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setMentionActive(mentionActive - 1);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMentionPanel();
        return;
      }
      if (e.key === 'Tab' || e.key === 'Enter') {
        e.preventDefault();
        insertMention();
        return;
      }
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      sendUserMessage();
    }
  });

  input.addEventListener('focus', () => {
    stickToBottom = chat.scrollHeight - chat.scrollTop - chat.clientHeight < 56;
  });

  /* Typing anywhere on the PC keyboard goes straight into the chat */
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.activeElement === input) return;

    const active = document.activeElement;
    if (active && active.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) {
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      input.focus({ preventScroll: true });
      return;
    }
    if (e.key.length === 1) {
      input.focus({ preventScroll: true });
    }
  });

  stage.addEventListener('pointerdown', (e) => {
    // On phones the game is full screen: tapping the room must not pop the
    // on-screen keyboard over it. Chat is typed on a PC keyboard.
    if (coarsePointer.matches) return;
    if (e.target.closest('button, input, .chat, .seek')) return;
    input.focus({ preventScroll: true });
  });

  /* ---------- Reaction counters ---------- */
  document.querySelectorAll('.react').forEach((btn) => {
    let count = 0;
    const out = btn.querySelector('.count');

    btn.addEventListener('click', () => {
      count += 1;
      out.textContent = String(count).padStart(2, '0');
      out.classList.remove('bump');
      void out.offsetWidth;
      out.classList.add('bump');

      const plus = document.createElement('span');
      plus.className = 'plus';
      plus.textContent = '+1';
      btn.appendChild(plus);
      plus.addEventListener('animationend', () => plus.remove(), { once: true });
    });
  });

  /* ---------- Music player ---------- */
  const TRACKS = [
    { artist: 'MIRA VEGA', title: 'Neon Rain', duration: 181.969 },
    { artist: 'KID ORBIT', title: 'Full Moon Drive', duration: 184 },
    { artist: 'LUNAR PULSE', title: 'Afterparty', duration: 149 }
  ];

  // Real audio. It starts only from the "DJ Оксана" badge, because browsers
  // block sound until the user interacts with the page.
  const REAL_TRACK = { artist: 'MIRA VEGA', title: 'Neon Rain', duration: 181.969 };
  const audio = new Audio('Track.mp3');
  audio.id = 'gameAudio';
  audio.hidden = true;
  audio.preload = 'metadata';
  audio.loop = true;
  audio.volume = 0.75;
  document.body.appendChild(audio);

  const artistEl = document.getElementById('artistName');
  const trackEl = document.getElementById('trackName');
  const fillEl = document.getElementById('barFill');
  const knobEl = document.getElementById('barKnob');
  const remainingEl = document.getElementById('remaining');
  const coverArt = document.getElementById('coverArt');
  const seekEl = document.getElementById('seek');
  const barTrackEl = document.getElementById('barTrack');
  const metaEl = document.querySelector('.meta');
  const audioToggle = document.getElementById('audioToggle');
  const djSeat = document.getElementById('djSeat');
  const djAvatar = document.getElementById('djAvatar');
  const djOff = document.getElementById('djOff');
  const BAR_WIDTH = 340;
  const KNOB_WIDTH = 46;

  // null — место свободно; 'oksana' / 'you' / 'anna' / 'vlad' / 'olga' — кто за пультом.
  const DJ_INFO = {
    oksana: { name: 'DJ Оксана', img: 'assets/dj.png' },
    you: { name: 'Вы', img: 'assets/you.png' },
    anna: { name: 'Anna_Star', img: 'assets/avatar-3.png' },
    vlad: { name: 'Vlad_K', img: 'assets/avatar-1.png' },
    olga: { name: 'Olga_Pro', img: 'assets/avatar-2.png' }
  };
  const DJ_VACANCY_MS = 60000;
  const AUTO_DJ_KEYS = ['anna', 'vlad', 'olga'];
  const AUTO_DJ_LINES = {
    anna: 'Раз диджея нет — я за пульт! 🎧',
    vlad: 'Место свободно? Тогда включаю погромче! 🎧',
    olga: 'Никого за пультом? Сейчас это исправлю! 🎧'
  };
  let vacantTimer = null;
  let lastAutoDj = null;
  let syncDjDancer = () => {};
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let trackIndex = 0;
  let current = 0;
  let dragging = false;
  let trackStartedAt = performance.now();
  let realAudio = false;

  function syncTrackClock() {
    trackStartedAt = performance.now() - current * 1000;
  }

  function realDuration() {
    return Number.isFinite(audio.duration) && audio.duration > 0
      ? audio.duration
      : REAL_TRACK.duration;
  }

  function activeDuration() {
    return realAudio ? realDuration() : TRACKS[trackIndex].duration;
  }

  function formatTime(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  function renderProgress() {
    const duration = activeDuration();
    const p = Math.max(0, Math.min(1, current / duration));
    fillEl.style.width = (p * BAR_WIDTH) + 'px';
    knobEl.style.left = (p * BAR_WIDTH - KNOB_WIDTH / 2) + 'px';
    remainingEl.textContent = '-' + formatTime(duration - current);
    seekEl.setAttribute('aria-valuemax', String(Math.round(duration)));
    seekEl.setAttribute('aria-valuenow', String(Math.round(current)));
    seekEl.setAttribute('aria-valuetext', formatTime(duration - current) + ' осталось');
  }

  function setTrack(index, startAt = 0, announce = false, animate = true) {
    trackIndex = ((index % TRACKS.length) + TRACKS.length) % TRACKS.length;
    current = startAt;
    trackStartedAt = performance.now() - current * 1000;
    const track = TRACKS[trackIndex];
    artistEl.textContent = track.artist;
    trackEl.textContent = track.title;
    renderProgress();

    if (animate) {
      metaEl.classList.remove('swap');
      void metaEl.offsetWidth;
      metaEl.classList.add('swap');

      if (coverArt.animate) {
        coverArt.animate(
          [
            { opacity: 0.25, transform: 'scale(.9)' },
            { opacity: 1, transform: 'scale(1)' }
          ],
          { duration: 480, easing: 'cubic-bezier(.22,.8,.26,1)' }
        );
      }
    }

    if (announce) {
      const djKey = currentDjPlayerKey();
      if (djKey) {
        addMessage({
          author: djKey,
          text: `В эфире новый трек — ${track.title}! 🎶`,
          animate: true
        });
      }
    }
  }

  function updateAudioToggle() {
    if (!djPresent) {
      audioToggle.classList.remove('is-playing');
      audioToggle.removeAttribute('aria-pressed');
      audioToggle.setAttribute('aria-label', 'Стать DJ');
      audioToggle.title = 'Стать DJ';
      return;
    }
    const playing = realAudio && !audio.paused;
    audioToggle.classList.toggle('is-playing', playing);
    audioToggle.setAttribute('aria-pressed', String(playing));
    const label = playing ? 'Пауза' : (realAudio ? 'Продолжить музыку' : 'Включить музыку');
    audioToggle.setAttribute('aria-label', label);
    audioToggle.title = label;
  }

  function startRealTrack() {
    realAudio = true;
    current = 0;
    artistEl.textContent = REAL_TRACK.artist;
    trackEl.textContent = REAL_TRACK.title;

    metaEl.classList.remove('swap');
    void metaEl.offsetWidth;
    metaEl.classList.add('swap');

    if (coverArt.animate) {
      coverArt.animate(
        [
          { opacity: 0.25, transform: 'scale(.9)' },
          { opacity: 1, transform: 'scale(1)' }
        ],
        { duration: 480, easing: 'cubic-bezier(.22,.8,.26,1)' }
      );
    }

    if (audio.readyState > 0) audio.currentTime = 0;
    const played = audio.play();
    if (played && typeof played.catch === 'function') {
      played.catch(updateAudioToggle);
    }
    updateAudioToggle();
    renderProgress();
  }

  // Inline SVG keeps the icon visible in every browser: CSS masks on an
  // external SVG are not supported everywhere. `currentColor` paints the
  // paths with the button's own #003806 text color.
  const HEADPHONES_ICON = [
    '<svg class="dj-headphones" viewBox="0 0 32 32" width="32" height="32" fill="currentColor" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">',
    '<path d="M4.25391 21.7924C4.25391 19.9214 5.393 18.2389 7.13017 17.5441L7.39441 17.4384C7.76032 17.292 8.15081 17.2168 8.54491 17.2168C10.2558 17.2168 11.6427 18.6037 11.6427 20.3146V28.8966C11.6427 30.6075 10.2558 31.9945 8.54491 31.9945C8.15081 31.9945 7.76032 31.9193 7.39441 31.7729L7.13017 31.6672C5.393 30.9723 4.25391 29.2899 4.25391 27.4189V21.7924Z"/>',
    '<path d="M27.8984 21.7924C27.8984 19.9214 26.7593 18.2389 25.0222 17.5441L24.7579 17.4384C24.392 17.292 24.0015 17.2168 23.6074 17.2168C21.8965 17.2168 20.5096 18.6037 20.5096 20.3146V28.8966C20.5096 30.6075 21.8965 31.9945 23.6074 31.9945C24.0015 31.9945 24.392 31.9193 24.7579 31.7729L25.0222 31.6672C26.7593 30.9723 27.8984 29.2899 27.8984 27.4189V21.7924Z"/>',
    '<path d="M27.8986 26.0808V15.2586C27.8986 1.43198 4.25436 0.99326 4.25436 15.2586V26.0808C4.25436 27.9866 1.29883 28.0695 1.29883 24.603L1.29883 15.2586C1.29883 -3.44134 30.8542 -3.43941 30.8542 15.2586V24.603C30.8542 28.0695 27.8986 27.9866 27.8986 26.0808Z"/>',
    '</svg>'
  ].join('');

  function renderDj() {
    const info = djPresent ? DJ_INFO[djPresent] : null;

    if (info) {
      if (djAvatar.getAttribute('src') !== info.img) {
        djAvatar.src = info.img;
        if (djAvatar.animate && !reduceMotion.matches) {
          djAvatar.animate(
            [
              { opacity: 0, transform: 'scale(.86)' },
              { opacity: 1, transform: 'scale(1)' }
            ],
            { duration: 280, easing: 'cubic-bezier(.22,.8,.26,1)' }
          );
        }
      }
      djSeat.classList.remove('is-vacant');
      djSeat.disabled = true;
      djSeat.setAttribute('aria-label', info.name);
      djOff.hidden = false;
      audioToggle.classList.remove('is-vacant');
      audioToggle.textContent = info.name;
    } else {
      djAvatar.src = 'assets/add_dj.png';
      if (djAvatar.animate && !reduceMotion.matches) {
        djAvatar.animate(
          [
            { opacity: 0, transform: 'scale(.86)' },
            { opacity: 1, transform: 'scale(1)' }
          ],
          { duration: 280, easing: 'cubic-bezier(.22,.8,.26,1)' }
        );
      }
      djSeat.classList.add('is-vacant');
      djSeat.disabled = false;
      djSeat.setAttribute('aria-label', 'Занять место DJ');
      djOff.hidden = true;
      audioToggle.classList.add('is-vacant');
      audioToggle.innerHTML = HEADPHONES_ICON + 'Стать DJ';
    }

    updateAudioToggle();
  }

  function clearVacantTimer() {
    if (vacantTimer) {
      clearTimeout(vacantTimer);
      vacantTimer = null;
    }
  }

  function scheduleVacantTakeover() {
    clearVacantTimer();
    vacantTimer = setTimeout(() => {
      vacantTimer = null;
      if (djPresent) return;

      const pool = AUTO_DJ_KEYS.filter((key) => key !== lastAutoDj);
      const key = randomOf(pool.length ? pool : AUTO_DJ_KEYS);
      lastAutoDj = key;
      setDj(key);
      addMessage({
        author: key,
        text: AUTO_DJ_LINES[key],
        animate: true
      });
    }, DJ_VACANCY_MS);
  }

  function setDj(who) {
    if (who === djPresent) return;
    djPresent = who;
    renderDj();
    refreshDjChat();
    syncDjDancer();
    if (djPresent) clearVacantTimer();
    else scheduleVacantTakeover();
  }

  audioToggle.addEventListener('click', () => {
    if (!djPresent) {
      setDj('you');
      return;
    }
    if (!realAudio) {
      startRealTrack();
      return;
    }
    if (audio.paused) {
      const played = audio.play();
      if (played && typeof played.catch === 'function') {
        played.catch(updateAudioToggle);
      }
    } else {
      audio.pause();
    }
    updateAudioToggle();
  });

  audio.addEventListener('play', updateAudioToggle);
  audio.addEventListener('pause', () => {
    current = audio.currentTime;
    renderProgress();
    updateAudioToggle();
  });
  audio.addEventListener('loadedmetadata', () => {
    if (realAudio) renderProgress();
  });

  /* DJ seat: red cross frees the spot, the plus frame or green button takes it.
     The music intentionally keeps playing while nobody is behind the console. */
  djOff.addEventListener('click', () => {
    if (djPresent) setDj(null);
  });

  djSeat.addEventListener('click', () => {
    if (!djPresent) setDj('you');
  });

  renderDj();

  function nextTrack() {
    setTrack(trackIndex + 1, 0, true);
  }

  function musicTick() {
    if (dragging) return;
    if (realAudio) {
      if (!audio.paused) current = audio.currentTime;
      renderProgress();
      return;
    }
    const track = TRACKS[trackIndex];
    const elapsed = (performance.now() - trackStartedAt) / 1000;
    if (elapsed >= track.duration) {
      nextTrack();
      return;
    }
    current = elapsed;
    renderProgress();
  }

  function seekFromPointer(e) {
    const rect = barTrackEl.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    current = p * activeDuration();
    if (realAudio) {
      if (audio.readyState > 0) audio.currentTime = current;
    } else {
      syncTrackClock();
    }
    renderProgress();
  }

  seekEl.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragging = true;
    try { seekEl.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
    seekFromPointer(e);
  });

  seekEl.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    seekFromPointer(e);
  });

  function endSeek(e) {
    if (!dragging) return;
    dragging = false;
    if (realAudio) {
      if (audio.readyState > 0) audio.currentTime = current;
    } else {
      syncTrackClock();
    }
    renderProgress();
    try { seekEl.releasePointerCapture(e.pointerId); } catch (err) { /* noop */ }
  }
  seekEl.addEventListener('pointerup', endSeek);
  seekEl.addEventListener('pointercancel', endSeek);

  seekEl.addEventListener('keydown', (e) => {
    const duration = activeDuration();
    let handled = true;
    if (e.key === 'ArrowLeft') current = Math.max(0, current - 5);
    else if (e.key === 'ArrowRight') current = Math.min(duration, current + 5);
    else if (e.key === 'Home') current = 0;
    else if (e.key === 'End') current = duration;
    else handled = false;

    if (handled) {
      e.preventDefault();
      if (realAudio) {
        if (audio.readyState > 0) {
          audio.currentTime = Math.min(current, Math.max(0, realDuration() - 0.05));
        }
      } else {
        syncTrackClock();
      }
      renderProgress();
    }
  });

  setTrack(0, 0, false, false);
  setInterval(musicTick, 120);

  /* ---------- Wandering / hopping dancers ---------- */
  const START_POSITIONS = [
    { x: 118, y: 1087 },
    { x: 328, y: 1174 },
    { x: 638, y: 1087 },
    { x: 770, y: 1196 }
  ];

  const BOUNDS = { xMin: 40, xMax: 860, yMin: 1040, yMax: 1195 };
  const HOP_MIN = 34;
  const HOP_MAX = 78;
  const MIN_DANCER_DISTANCE = 195;

  const dancers = Array.from(document.querySelectorAll('.dancer')).map((el, i) => {
    const start = START_POSITIONS[i];
    return {
      el,
      body: el.querySelector('.body'),
      shadow: el.querySelector('.shadow'),
      x: start.x,
      y: start.y,
      tx: start.x,
      ty: start.y,
      speed: 52 + i * 4 + Math.random() * 18,
      phase: Math.random() * Math.PI * 2,
      pauseUntil: 0,
      nextHop: 0,
      hop: null
    };
  });

  function pickTarget(dancer) {
    let best = null;
    let bestScore = -Infinity;

    for (let i = 0; i < 26; i += 1) {
      const x = BOUNDS.xMin + Math.random() * (BOUNDS.xMax - BOUNDS.xMin);
      const y = BOUNDS.yMin + Math.random() * (BOUNDS.yMax - BOUNDS.yMin);
      let minDist = Infinity;
      for (const other of dancers) {
        if (other === dancer) continue;
        const distToCurrent = Math.hypot(other.x - x, other.y - y);
        const distToTarget = Math.hypot(other.tx - x, other.ty - y);
        const dist = Math.min(distToCurrent, distToTarget);
        if (dist < minDist) minDist = dist;
      }
      if (minDist > bestScore) {
        bestScore = minDist;
        best = { x, y };
      }
    }

    dancer.tx = best.x;
    dancer.ty = best.y;
  }

  function startHop(dancer, now) {
    dancer.hop = {
      start: now,
      duration: 580 + Math.random() * 300,
      height: HOP_MIN + Math.random() * (HOP_MAX - HOP_MIN)
    };
  }

  function separateDancers() {
    for (let pass = 0; pass < 2; pass += 1) {
      for (let i = 0; i < dancers.length; i += 1) {
        for (let j = i + 1; j < dancers.length; j += 1) {
          const a = dancers[i];
          const b = dancers[j];
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          let dist = Math.hypot(dx, dy);

          if (dist < 0.01) {
            dx = Math.random() - 0.5;
            dy = Math.random() - 0.5;
            dist = Math.hypot(dx, dy) || 1;
          }

          if (dist < MIN_DANCER_DISTANCE) {
            const push = (MIN_DANCER_DISTANCE - dist) * 0.32;
            const nx = dx / dist;
            const ny = dy / dist;
            a.x -= nx * push;
            a.y -= ny * push;
            b.x += nx * push;
            b.y += ny * push;
          }
        }
      }

      for (const dancer of dancers) {
        dancer.x = Math.max(BOUNDS.xMin, Math.min(BOUNDS.xMax, dancer.x));
        dancer.y = Math.max(BOUNDS.yMin, Math.min(BOUNDS.yMax, dancer.y));
      }
    }
  }

  /* initial placing */
  dancers.forEach((dancer, i) => {
    dancer.el.style.transform = `translate3d(${dancer.x}px, ${dancer.y}px, 0)`;
    dancer.el.style.zIndex = dancer.y > 1080 ? '3' : '2';
    dancer.pauseUntil = performance.now() + 1000 + i * 520;
    dancer.nextHop = performance.now() + 1800 + i * 780 + Math.random() * 1600;
  });
  dancers.forEach((dancer) => pickTarget(dancer));

  /* A visitor who takes the DJ seat leaves the dancefloor for a while */
  const DJ_DANCER_INDEX = { anna: 2, vlad: 0, olga: 1 };
  syncDjDancer = () => {
    dancers.forEach((dancer) => { dancer.el.style.display = ''; });
    if (!djPresent) return;
    const index = DJ_DANCER_INDEX[djPresent];
    if (index == null) return;
    const dancer = dancers[index];
    if (dancer) dancer.el.style.display = 'none';
  };
  syncDjDancer();

  let danceLast = performance.now();

  function danceStep() {
    const now = performance.now();
    const dt = Math.min(0.08, (now - danceLast) / 1000);
    danceLast = now;

    dancers.forEach((dancer) => {
      if (!dancer.hop && now >= dancer.nextHop) {
        startHop(dancer, now);
      }

      if (dancer.hop) {
        const p = (now - dancer.hop.start) / dancer.hop.duration;
        if (p >= 1) {
          dancer.hop = null;
          dancer.nextHop = now + 2600 + Math.random() * 3900;
        }
      }

      if (now >= dancer.pauseUntil) {
        const dx = dancer.tx - dancer.x;
        const dy = dancer.ty - dancer.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 7) {
          dancer.pauseUntil = now + 550 + Math.random() * 2200;
          pickTarget(dancer);
        } else {
          const step = Math.min(dist, dancer.speed * dt * (dancer.hop ? 1.1 : 1));
          dancer.x += (dx / dist) * step;
          dancer.y += (dy / dist) * step;
        }
      }
    });

    separateDancers();

    dancers.forEach((dancer) => {
      let lift = 0;
      let tilt = 0;
      let hopHeight = 0;

      if (dancer.hop) {
        const p = (now - dancer.hop.start) / dancer.hop.duration;
        hopHeight = dancer.hop.height;
        const arc = Math.sin(Math.PI * Math.max(0, Math.min(1, p)));
        lift = hopHeight * arc;
        tilt = Math.sin(p * Math.PI * 2) * 2.4;
      }

      const idleBob = dancer.hop ? 0 : Math.abs(Math.sin(now / 220 + dancer.phase)) * 2.2;
      dancer.body.style.transform = `translateY(${-(lift + idleBob)}px) rotate(${tilt}deg)`;

      const shadowScale = hopHeight ? 1 - (lift / hopHeight) * 0.3 : 1;
      dancer.shadow.style.transform = `scale(${shadowScale.toFixed(3)})`;
      dancer.shadow.style.opacity = String(0.5 + 0.5 * shadowScale);

      dancer.el.style.transform = `translate3d(${dancer.x.toFixed(2)}px, ${dancer.y.toFixed(2)}px, 0)`;
      dancer.el.style.zIndex = dancer.y > 1100 ? '3' : '2';
    });
  }

  setInterval(danceStep, 33);

  /* ---------- Placeholder hints ---------- */
  const PLACEHOLDER_HINTS = ['Написать в чат', '@ - Отметить игрока...'];
  let hintIndex = 0;
  let hintSwapping = false;

  setInterval(() => {
    if (hintSwapping) return;
    hintSwapping = true;
    input.classList.add('ph-fade');
    setTimeout(() => {
      hintIndex = (hintIndex + 1) % PLACEHOLDER_HINTS.length;
      input.placeholder = PLACEHOLDER_HINTS[hintIndex];
      input.classList.remove('ph-fade');
      hintSwapping = false;
    }, 320);
  }, 3000);

  /* ---------- Start ---------- */
  setTimeout(() => {
    input.focus({ preventScroll: true });
  }, 180);
})();
