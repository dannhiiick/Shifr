const state = {
  currentUser: null,
  notes: [],
  activeNoteId: null,
};

const API = {
  register: 'api/register.php',
  login: 'api/login.php',
  logout: 'api/logout.php',
  me: 'api/me.php',
  notes: 'api/notes.php',
};

const webCrypto = globalThis.crypto;

document.addEventListener('DOMContentLoaded', () => {
  bindShortcuts();
  initAlgoDropdown();
  initAppleReveal();
  animateStatsApple();
  countChars();
  updateStrength('');
  checkUrlMessages();
  checkSession();
  runCryptoSelfTest();
  initNavGlassScroll();
  initMicroMotion();
  initCinematicTimeline();
});

function checkUrlMessages() {
  const params = new URLSearchParams(window.location.search);
  const error = params.get('auth_error');
  const ok = params.get('auth_ok');
  const type = params.get('type');

  if (error || ok) {
    window.history.replaceState({}, document.title, '/');
  }

  if (error) {
    openAuthModal(type === 'reg' ? 'register' : 'login');
    $('auth-error').textContent = decodeURIComponent(error);
  } else if (ok === 'reg') {
    showToast('Аккаунт создан, теперь войди');
    openAuthModal('login');
  } else if (ok === '1') {
    showToast('Вход выполнен');
  }
}

function $(id) {
  return document.getElementById(id);
}

function bindShortcuts() {
  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey && event.key === 'Enter') {
      event.preventDefault();
      doEncrypt();
    }

    if (event.key === 'Escape') {
      closeAuthModal();
    }
  });
}

function initAppleReveal() {
  const items = document.querySelectorAll('.reveal, .feat-item, .step, .note-item');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const el = entry.target;

      if (entry.isIntersecting) {
        const delay = Number(el.dataset.delay || 0);
        el.style.setProperty('--stagger', `${delay}ms`);
        el.classList.add('in');
      } else {
        if (el.classList.contains('reveal') || el.classList.contains('feat-item') || el.classList.contains('step')) {
          el.classList.remove('in');
          el.style.removeProperty('--stagger');
        }
      }
    });
  }, {
    threshold: 0.18,
    rootMargin: '0px 0px -10% 0px'
  });

  let featIndex = 0;
  let stepIndex = 0;
  items.forEach((el) => {
    if (el.classList.contains('feat-item')) {
      el.dataset.delay = featIndex * 80;
      featIndex += 1;
    } else if (el.classList.contains('step')) {
      el.dataset.delay = stepIndex * 70;
      stepIndex += 1;
    } else if (el.classList.contains('note-item')) {
      el.dataset.delay = 0;
    } else {
      el.dataset.delay = 0;
    }
    observer.observe(el);
  });
}

function animateStatsApple() {
  document.querySelectorAll('.stat-num').forEach((el) => {
    const target = Number(el.dataset.target || 0);
    const suffix = el.dataset.suffix || '';
    const started = performance.now();
    const duration = 2000;

    function tick(now) {
      const elapsed = now - started;
      const progress = Math.min(elapsed / duration, 1);
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      const value = Math.round(target * easeOutQuart);
      el.textContent = `${value}${suffix}`;
      if (progress < 1) {
        requestAnimationFrame(tick);
      }
    }

    requestAnimationFrame(tick);
  });
}

function switchTab(tab) {
  $('tab-login').classList.toggle('active', tab === 'login');
  $('tab-reg').classList.toggle('active', tab === 'register');
  $('form-login').classList.toggle('is-hidden', tab !== 'login');
  $('form-register').classList.toggle('is-hidden', tab !== 'register');
  $('auth-error').textContent = '';
}

function openAuthModal(tab = 'login') {
  switchTab(tab);
  const modal = $('auth-modal');
  modal.classList.remove('is-hidden');
  requestAnimationFrame(() => {
    modal.style.opacity = '1';
    modal.style.backdropFilter = 'blur(20px)';
  });
}

function closeAuthModal() {
  const modal = $('auth-modal');
  modal.style.opacity = '0';
  modal.style.backdropFilter = 'blur(0px)';
  setTimeout(() => {
    modal.classList.add('is-hidden');
    $('auth-error').textContent = '';
  }, 400);
}

async function apiFetch(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = { ok: false, error: 'Сервер вернул некорректный ответ' };
  }

  if (!response.ok || !payload.ok) {
    throw new Error(payload?.error || 'Ошибка запроса');
  }

  return payload.data;
}

function lockAuth(locked) {
  $('btn-login-submit').disabled = locked;
  $('btn-reg-submit').disabled = locked;
}

async function submitRegister() {
  const username = $('reg-username').value;
  const email = $('reg-email').value;
  const password = $('reg-pass').value;

  try {
    lockAuth(true);
    await apiFetch(API.register, {
      method: 'POST',
      body: JSON.stringify({ username, email, password }),
    });
    showToast('Аккаунт создан, теперь войди');
    openAuthModal('login');
  } catch (err) {
    $('auth-error').textContent = err.message;
  } finally {
    lockAuth(false);
  }
}

async function submitLogin() {
  const email = $('login-email').value;
  const password = $('login-pass').value;

  try {
    lockAuth(true);
    await apiFetch(API.login, {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    closeAuthModal();
    showToast('Вход выполнен');
    await checkSession();
  } catch (err) {
    $('auth-error').textContent = err.message;
  } finally {
    lockAuth(false);
  }
}

async function checkSession() {
  try {
    const user = await apiFetch(API.me);
    state.currentUser = user;
    applyAuthState(true, user);
    
    if (document.getElementById('advanced-notes-list')) {
      await loadAdvancedNotes();
    } else {
      await loadNotes();
    }
  } catch {
    state.currentUser = null;
    applyAuthState(false);
  }
}

function applyAuthState(isAuthed, user = null) {
  $('auth-open-btn').classList.toggle('is-hidden', isAuthed);
  $('user-bar').classList.toggle('is-hidden', !isAuthed);

  if (isAuthed && user) {
    $('user-name').textContent = user.username || user.email || 'user';
  }
}

async function doLogout() {
  try {
    await apiFetch(API.logout);
    state.currentUser = null;
    applyAuthState(false);
    state.notes = [];
    renderNotes();
    showToast('Вы вышли из аккаунта');
  } catch (err) {
    console.error(err);
    showToast(err.message);
  }
}

function countChars() {
  const input = $('note-in').value;
  const output = $('note-out').value;
  $('in-chars').textContent = `${input.length} символов`;
  $('out-chars').textContent = output ? `${output.length} символов` : '—';
}

function updateStrength(value) {
  const score =
    Number(value.length >= 8) +
    Number(/[A-ZА-Я]/.test(value)) +
    Number(/[0-9]/.test(value)) +
    Number(/[^A-Za-zА-Яа-я0-9]/.test(value));

  const colors = ['#6b4b4b', '#8b6c45', '#9a8f46', '#5a9e7a'];
  for (let i = 0; i < 4; i += 1) {
    const dot = $(`s${i}`);
    dot.style.background = i < score ? colors[Math.min(score - 1, colors.length - 1)] : '';
    dot.style.transform = i < score ? 'scale(1.2)' : 'scale(1)';
  }
}

function toggleEye() {
  const input = $('pass');
  const isHidden = input.type === 'password';
  input.type = isHidden ? 'text' : 'password';

  const ico = $('eye-ico');
  if (isHidden) {
    ico.innerHTML = `
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"></path>
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"></path>
      <line x1="1" y1="1" x2="23" y2="23"></line>
    `;
  } else {
    ico.innerHTML = `
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
      <circle cx="12" cy="12" r="3"></circle>
    `;
  }
}

function setStatus(mode, text) {
  const dot = $('sdot');
  const label = $('cstat');
  dot.className = `status-dot${mode ? ` ${mode}` : ''}`;
  label.className = `chrome-status${mode ? ` ${mode}` : ''}`;
  label.textContent = text;
}

function setMask(on, text = 'PROCESSING') {
  const mask = $('mask');
  mask.classList.toggle('on', on);
  $('mask-txt').textContent = text;
  if (on) {
    mask.style.animation = 'maskPulse 2s infinite';
  } else {
    mask.style.animation = '';
  }
}

function doClear() {
  $('note-in').value = '';
  $('note-out').value = '';
  $('note-title-input').value = '';
  $('pass').value = '';
  state.activeNoteId = null;
  countChars();
  updateStrength('');
  renderNotes();
  setStatus('', 'idle');
}

function ensureCryptoSupport() {
  if (typeof TextEncoder === 'undefined') {
    throw new Error('В браузере нет TextEncoder');
  }

  if (!globalThis.crypto || !globalThis.crypto.subtle) {
    throw new Error(
      'Web Crypto API недоступен на ' + location.hostname + '. ' +
      'Добавь адрес в chrome://flags/#unsafely-treat-insecure-origin-as-secure ' +
      'или настрой HTTPS.'
    );
  }
}

let _noble = null;
async function getNobleCiphers() {
  if (_noble) return _noble;
  const mod = await import('https://esm.sh/@noble/ciphers@1.1.0/chacha');
  _noble = mod;
  return _noble;
}

async function libEncrypt(config, keyBytes, iv, plaintext) {
  if (config.lib === 'chacha20poly1305') {
    const { chacha20poly1305 } = await getNobleCiphers();
    const stream = chacha20poly1305(keyBytes, iv);
    return stream.encrypt(plaintext);
  }
  if (config.lib === 'xchacha20poly1305') {
    const { xchacha20poly1305 } = await getNobleCiphers();
    const stream = xchacha20poly1305(keyBytes, iv);
    return stream.encrypt(plaintext);
  }
  throw new Error(`Неизвестный lib-алгоритм: ${config.lib}`);
}

async function libDecrypt(config, keyBytes, iv, ciphertext) {
  if (config.lib === 'chacha20poly1305') {
    const { chacha20poly1305 } = await getNobleCiphers();
    const stream = chacha20poly1305(keyBytes, iv);
    return stream.decrypt(ciphertext);
  }
  if (config.lib === 'xchacha20poly1305') {
    const { xchacha20poly1305 } = await getNobleCiphers();
    const stream = xchacha20poly1305(keyBytes, iv);
    return stream.decrypt(ciphertext);
  }
  throw new Error(`Неизвестный lib-алгоритм: ${config.lib}`);
}

const ALGO_CONFIGS = {
  'aes-gcm': { marker: 'CN1', subtle: 'AES-GCM', keyLength: 256, ivLength: 12 },
  'aes-cbc': { marker: 'CN2', subtle: 'AES-CBC', keyLength: 256, ivLength: 16 },
  'aes-ctr': { marker: 'CN3', subtle: 'AES-CTR', keyLength: 256, ivLength: 16, ctrLength: 64 },
  'aes-gcm-128': { marker: 'CN5', subtle: 'AES-GCM', keyLength: 128, ivLength: 12 },
  'aes-cbc-128': { marker: 'CN7', subtle: 'AES-CBC', keyLength: 128, ivLength: 16 },
  'aes-ctr-128': { marker: 'CN9', subtle: 'AES-CTR', keyLength: 128, ivLength: 16, ctrLength: 64 },
  'chacha20': { marker: 'CN10', subtle: null, keyLength: 256, ivLength: 12, lib: 'chacha20poly1305' },
  'xchacha20': { marker: 'CN11', subtle: null, keyLength: 256, ivLength: 24, lib: 'xchacha20poly1305' },
  'aes-siv': { marker: 'CN12', subtle: null, keyLength: 512, ivLength: 32, lib: 'aes256gcm' },
};

const PREFIX_TO_ALGO = Object.fromEntries(
  Object.entries(ALGO_CONFIGS).map(([algo, cfg]) => [cfg.marker, algo])
);

async function deriveKey(password, salt, config = ALGO_CONFIGS['aes-gcm']) {
  const enc = new TextEncoder();
  const baseKey = await webCrypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);

  if (config.subtle === null) {
    const keyBits = config.keyLength;
    const rawKey = await webCrypto.subtle.deriveBits({
      name: 'PBKDF2',
      salt,
      iterations: 100000,
      hash: 'SHA-256',
    }, baseKey, keyBits);
    return new Uint8Array(rawKey);
  }

  return webCrypto.subtle.deriveKey({
    name: 'PBKDF2',
    salt,
    iterations: 100000,
    hash: 'SHA-256',
  }, baseKey, { name: config.subtle, length: config.keyLength }, false, ['encrypt', 'decrypt']);
}

function concatBytes(...chunks) {
  const size = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const result = new Uint8Array(size);
  let offset = 0;

  chunks.forEach((chunk) => {
    result.set(chunk, offset);
    offset += chunk.length;
  });

  return result;
}

function toHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function fromHex(value) {
  const clean = value.replace(/\s+/g, '').toLowerCase();
  if (!clean || clean.length % 2 !== 0 || /[^0-9a-f]/.test(clean)) {
    throw new Error('Неверный hex-формат шифртекста');
  }

  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < clean.length; i += 2) {
    out[i / 2] = parseInt(clean.slice(i, i + 2), 16);
  }
  return out;
}

function fromLegacyBase64(value) {
  const normalized = value.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  try {
    const binary = atob(normalized);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  } catch {
    throw new Error('Неверный формат шифртекста (base64 не распознан)');
  }
}

function serializeCipherPayload(prefix, salt, ivOrCounter, encrypted) {
  return `${prefix}.${toHex(salt)}.${toHex(ivOrCounter)}.${toHex(encrypted)}`;
}

function parseCipherPayload(cipher) {
  const trimmed = cipher.trim();
  const dotPos = trimmed.indexOf('.');
  if (dotPos < 3 || dotPos > 4) {
    throw new Error('Неверный формат зашифрованного текста');
  }
  const marker = trimmed.slice(0, dotPos);
  if (!PREFIX_TO_ALGO[marker]) {
    throw new Error('Неверный формат зашифрованного текста');
  }

  const payload = trimmed.slice(dotPos + 1);
  const parts = payload.split('.');

  if (parts.length === 3) {
    return {
      marker,
      algorithm: PREFIX_TO_ALGO[marker],
      salt: fromHex(parts[0]),
      ivOrCounter: fromHex(parts[1]),
      data: fromHex(parts[2]),
    };
  }

  if (marker !== 'CN1') {
    throw new Error('Неверный формат шифртекста');
  }

  const bytes = fromLegacyBase64(payload);
  if (bytes.length < 29) {
    throw new Error('Шифртекст слишком короткий');
  }

  return {
    marker: 'CN1',
    algorithm: 'aes-gcm',
    salt: bytes.slice(0, 16),
    ivOrCounter: bytes.slice(16, 28),
    data: bytes.slice(28),
  };
}

function getCipherAlgorithm() {
  return $('cipher-algo')?.value || 'aes-gcm';
}

function setCipherAlgorithm(algo) {
  const valueInput = $('cipher-algo');
  const btn = $('cipher-algo-btn');
  const menu = $('cipher-algo-menu');
  if (!valueInput || !btn || !menu) {
    return;
  }
  const option = menu.querySelector(`.algo-opt[data-value="${algo}"]`);
  if (!option) {
    return;
  }

  valueInput.value = algo;
  btn.textContent = option.textContent || algo;
  menu.querySelectorAll('.algo-opt').forEach((el) => el.classList.toggle('active', el === option));
}

function initAlgoDropdown() {
  const wrap = document.querySelector('.algo-wrap');
  const btn = $('cipher-algo-btn');
  const menu = $('cipher-algo-menu');
  const valueInput = $('cipher-algo');
  if (!wrap || !btn || !menu || !valueInput) {
    return;
  }

  btn.addEventListener('click', () => {
    const isOpen = wrap.classList.toggle('open');
    btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  });

  menu.querySelectorAll('.algo-opt').forEach((opt) => {
    opt.addEventListener('click', () => {
      setCipherAlgorithm(opt.dataset.value || 'aes-gcm');
      wrap.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    });
  });

  document.addEventListener('click', (event) => {
    if (!wrap.contains(event.target)) {
      wrap.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    }
  });

  setCipherAlgorithm(valueInput.value || 'aes-gcm');
}

function getAlgoConfig(algo) {
  return ALGO_CONFIGS[algo] || ALGO_CONFIGS['aes-gcm'];
}

function getAlgoParams(config, ivOrCounter) {
  if (config.subtle === 'AES-CBC') {
    return { name: 'AES-CBC', iv: ivOrCounter };
  }
  if (config.subtle === 'AES-CTR') {
    let counter = ivOrCounter;
    if (counter.length !== 16) {
      const padded = new Uint8Array(16);
      padded.set(counter.slice(0, 16));
      counter = padded;
    }
    return { name: 'AES-CTR', counter, length: config.ctrLength || 64 };
  }
  return { name: 'AES-GCM', iv: ivOrCounter };
}

async function doEncrypt() {
  const text = $('note-in').value;
  const password = $('pass').value;
  const algorithm = getCipherAlgorithm();
  const config = getAlgoConfig(algorithm);
  const marker = config.marker;

  if (!text.trim()) {
    showToast('Введи текст для шифрования');
    return;
  }

  if (!password) {
    showToast('Введи пароль');
    return;
  }

  try {
    ensureCryptoSupport();
    setMask(true, 'ENCRYPTING');
    setStatus('run', 'encrypting');

    const salt = webCrypto.getRandomValues(new Uint8Array(16));
    const ivOrCounter = webCrypto.getRandomValues(new Uint8Array(config.ivLength));
    const key = await deriveKey(password, salt, config);
    const encoded = new TextEncoder().encode(text);
    let encrypted;

    if (config.subtle === null) {
      encrypted = await libEncrypt(config, key, ivOrCounter, encoded);
    } else {
      const algoParams = getAlgoParams(config, ivOrCounter);
      encrypted = new Uint8Array(await webCrypto.subtle.encrypt(algoParams, key, encoded));
    }

    $('note-out').value = serializeCipherPayload(marker, salt, ivOrCounter, encrypted);
    countChars();
    setStatus('ok', 'encrypted');
    showToast(`Текст зашифрован (${algorithm.toUpperCase()})`);
  } catch (error) {
    console.error(error);
    setStatus('err', 'error');
    showToast(getErrorMessage(error, 'Не удалось зашифровать'));
  } finally {
    setMask(false);
  }
}

async function doDecrypt() {
  const cipher = ($('note-out').value.trim() || $('note-in').value.trim());
  const password = $('pass').value;

  if (!cipher) {
    showToast('Вставь зашифрованный текст в правую панель');
    return;
  }

  if (!/^CN([1-9]|1[0-2])\./.test(cipher)) {
    showToast('Это не шифртекст CipherNote. Должен начинаться с CN1...CN9.');
    return;
  }

  if (!password) {
    showToast('Введи пароль для расшифровки');
    return;
  }

  try {
    ensureCryptoSupport();
    setMask(true, 'DECRYPTING');
    setStatus('run', 'decrypting');

    const parsed = parseCipherPayload(cipher);
    const config = getAlgoConfig(parsed.algorithm);
    const key = await deriveKey(password, parsed.salt, config);
    let decrypted;

    if (config.subtle === null) {
      decrypted = await libDecrypt(config, key, parsed.ivOrCounter, parsed.data);
    } else {
      const algoParams = getAlgoParams(config, parsed.ivOrCounter);
      decrypted = await webCrypto.subtle.decrypt(algoParams, key, parsed.data);
    }

    $('note-out').value = new TextDecoder().decode(decrypted);
    setCipherAlgorithm(parsed.algorithm);
    countChars();
    setStatus('ok', 'decrypted');
    showToast(`Заметка расшифрована (${parsed.algorithm.toUpperCase()})`);
  } catch (error) {
    console.error(error);
    setStatus('err', 'error');
    const isWrongKey = error.name === 'OperationError' || (error.message && error.message.toLowerCase().includes('operationerror'));
    showToast(isWrongKey ? 'Неверный пароль или данные повреждены' : getErrorMessage(error, 'Не удалось расшифровать'));
  } finally {
    setMask(false);
  }
}

async function doCopy() {
  const text = $('note-out').value.trim();
  if (!text) {
    showToast('Копировать нечего');
    return;
  }

  try {
    await navigator.clipboard.writeText(text);
    const btn = $('bcp');
    btn.classList.add('done');
    btn.style.transform = 'scale(0.95)';
    setTimeout(() => btn.style.transform = '', 150);
    showToast('Скопировано');
    setTimeout(() => {
      btn.classList.remove('done');
      btn.style.transform = '';
    }, 1200);
  } catch {
    showToast('Не удалось скопировать');
  }
}

async function doSave(forceNew = false) {
  if (!state.currentUser) {
    openAuthModal('login');
    showToast('Войди, чтобы сохранять заметки');
    return;
  }

  const outValue = $('note-out').value.trim();
  const inValue = $('note-in').value.trim();
  const ciphertext = /^CN[1-9]\./.test(outValue) ? outValue : inValue;
  if (!/^CN([1-9]|1[0-2])\./.test(ciphertext)) {
    showToast('Сначала зашифруй заметку');
    return;
  }

  try {
    setStatus('run', 'saving');
    const noteId = forceNew ? null : state.activeNoteId;
    const data = await apiFetch(API.notes, {
      method: 'POST',
      body: JSON.stringify({
        id: noteId,
        title: $('note-title-input').value.trim(),
        ciphertext,
      }),
    });

    state.activeNoteId = data.id;
    await loadNotes();
    setStatus('ok', 'saved');
    showToast(forceNew ? 'Новая заметка сохранена' : 'Заметка сохранена');
  } catch (error) {
    console.error(error);
    setStatus('err', 'error');
    showToast(error.message);
  }
}

async function loadNotes() {
  if (!state.currentUser) {
    state.notes = [];
    renderNotes();
    return;
  }

  try {
    state.notes = await apiFetch(API.notes);
    renderNotes();
  } catch (error) {
    console.error(error);
    showToast(error.message);
  }
}

function renderNotes() {
  const list = $('notes-list');
  const empty = $('notes-empty');

  list.innerHTML = '';
  empty.classList.toggle('is-hidden', state.notes.length > 0);

  state.notes.forEach((note, index) => {
    const item = document.createElement('article');
    item.className = `note-item${note.id === state.activeNoteId ? ' active' : ''}`;
    item.dataset.delay = index * 30;
    item.dataset.dir = 'scale';

    item.style.opacity = '0';
    item.style.transform = 'scale(0.95) translateY(10px)';

    item.innerHTML = `
      <button class="note-del-btn" type="button" title="Удалить">×</button>
      <div class="note-item-title">${escapeHtml(note.title || 'Без названия')}</div>
      <div class="note-item-date">${formatDate(note.updated_at || note.created_at)}</div>
      <div class="note-item-preview">${escapeHtml((note.ciphertext || '').slice(0, 72))}${note.ciphertext && note.ciphertext.length > 72 ? '…' : ''}</div>
    `;

    item.addEventListener('click', () => selectNote(note.id));
    item.querySelector('.note-del-btn').addEventListener('click', async (event) => {
      event.stopPropagation();
      await deleteNote(note.id);
    });

    list.appendChild(item);

    requestAnimationFrame(() => {
      setTimeout(() => {
        item.style.transition = 'all 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)';
        item.style.opacity = '1';
        item.style.transform = 'scale(1) translateY(0)';
      }, index * 30);
    });
  });
}

function selectNote(id) {
  const note = state.notes.find((item) => item.id === id);
  if (!note) {
    return;
  }

  state.activeNoteId = note.id;
  $('note-title-input').value = note.title || '';
  $('note-in').value = note.ciphertext || '';
  $('note-out').value = '';
  countChars();
  renderNotes();
  showToast('Заметка загружена');
}

async function deleteNote(id) {
  try {
    await apiFetch(`${API.notes}?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (state.activeNoteId === id) {
      state.activeNoteId = null;
      $('note-title-input').value = '';
      $('note-out').value = '';
      $('note-in').value = '';
      countChars();
    }
    await loadNotes();
    showToast('Заметка удалена');
  } catch (error) {
    console.error(error);
    showToast(error.message);
  }
}

function showToast(message) {
  const toast = $('toast');
  $('toast-msg').textContent = message;
  toast.classList.add('on');
  toast.style.backdropFilter = 'blur(20px)';
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.classList.remove('on');
    setTimeout(() => toast.style.backdropFilter = '', 300);
  }, 2200);
}

function formatDate(value) {
  if (!value) {
    return 'без даты';
  }

  const date = new Date(String(value).replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return new Intl.DateTimeFormat('ru-RU', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getErrorMessage(error, fallback) {
  if (!error) return fallback;
  if (typeof error === 'string' && error.trim()) return error;
  if (error.message && String(error.message).trim()) return String(error.message);
  if (error.name && String(error.name).trim()) return `${fallback}: ${String(error.name)}`;
  const text = String(error).trim();
  return text && text !== '[object Object]' ? `${fallback}: ${text}` : fallback;
}

async function runCryptoSelfTest() {
  try {
    ensureCryptoSupport();
    const sampleText = 'self-test';
    const samplePass = 'self-test-pass';
    const salt = webCrypto.getRandomValues(new Uint8Array(16));
    const iv = webCrypto.getRandomValues(new Uint8Array(12));
    const config = getAlgoConfig('aes-gcm');
    const key = await deriveKey(samplePass, salt, config);
    const encrypted = new Uint8Array(
      await webCrypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(sampleText))
    );
    const cipher = serializeCipherPayload('CN1', salt, iv, encrypted);
    const parsed = parseCipherPayload(cipher);
    const key2 = await deriveKey(samplePass, parsed.salt, config);
    const decrypted = await webCrypto.subtle.decrypt({ name: 'AES-GCM', iv: parsed.ivOrCounter }, key2, parsed.data);
    const text = new TextDecoder().decode(decrypted);

    if (text !== sampleText) {
      throw new Error('Самопроверка шифрования не совпала');
    }
  } catch (error) {
    console.error('Crypto self-test failed:', error);
    setStatus('err', 'crypto failed');
    showToast(getErrorMessage(error, 'Самопроверка шифрования не прошла'));
  }
}

function filterNotes(value) {
  const items = document.querySelectorAll('.note-item');
  items.forEach(item => {
    const text = item.innerText.toLowerCase();
    const shouldShow = text.includes(value.toLowerCase());
    item.style.transition = 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)';
    item.style.opacity = shouldShow ? '1' : '0';
    item.style.transform = shouldShow ? 'scale(1) translateY(0)' : 'scale(0.9) translateY(10px)';
    setTimeout(() => {
      item.style.display = shouldShow ? '' : 'none';
    }, shouldShow ? 0 : 400);
  });
}

(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const root = document.documentElement;
  const orbA = document.querySelector('.orb-a');
  const orbB = document.querySelector('.orb-b');
  const orbC = document.querySelector('.orb-c');
  if (!orbA || !orbB || !orbC) return;

  let mouseX = 0;
  let mouseY = 0;
  let frameScheduled = false;

  function applyParallax() {
    frameScheduled = false;
    const x = (mouseX / window.innerWidth - 0.5) * 2;
    const y = (mouseY / window.innerHeight - 0.5) * 2;
    root.style.setProperty('--orb-mx', `${(x * 14).toFixed(2)}px`);
    root.style.setProperty('--orb-my', `${(y * 12).toFixed(2)}px`);
  }

  function scheduleParallax() {
    if (frameScheduled) return;
    frameScheduled = true;
    requestAnimationFrame(applyParallax);
  }

  window.addEventListener('mousemove', (event) => {
    mouseX = event.clientX;
    mouseY = event.clientY;
    scheduleParallax();
  });

  window.addEventListener('scroll', () => {
    const depth = Math.min(window.scrollY * 0.02, 28);
    root.style.setProperty('--orb-depth', `${depth.toFixed(2)}px`);
  }, { passive: true });
})();

function initNavGlassScroll() {
  const nav = document.querySelector('nav');
  if (!nav) return;

  const update = () => {
    const scrolled = window.scrollY > 12;
    nav.style.background = scrolled ? 'rgba(8, 8, 8, 0.72)' : 'rgba(8, 8, 8, 0.88)';
    nav.style.backdropFilter = scrolled ? 'blur(22px)' : 'blur(16px)';
    nav.style.borderColor = scrolled ? 'rgba(255,255,255,0.08)' : '';
    nav.style.boxShadow = scrolled ? '0 10px 36px rgba(0,0,0,0.34)' : 'none';
  };

  update();
  window.addEventListener('scroll', update, { passive: true });
}

function initMicroMotion() {
  const interactiveTargets = document.querySelectorAll('.btn-hero, .nav-btn, .logo-mark');
  if (!interactiveTargets.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  interactiveTargets.forEach((el) => {
    el.classList.add('magnetic');
    el.addEventListener('mousemove', (event) => {
      const rect = el.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      const rotateX = y * -6;
      const rotateY = x * 8;
      const tx = x * 8;
      const ty = y * 6 - 2;
      el.style.setProperty('--mx', `${tx}px`);
      el.style.setProperty('--my', `${ty}px`);
      el.style.setProperty('--rx', `${rotateX}deg`);
      el.style.setProperty('--ry', `${rotateY}deg`);
    });

    el.addEventListener('mouseleave', () => {
      el.style.setProperty('--mx', '0px');
      el.style.setProperty('--my', '0px');
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
    });
  });
}

function initCinematicTimeline() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const root = document.documentElement;
  const hero = document.querySelector('.hero');
  if (!hero) return;

  let ticking = false;
  const update = () => {
    ticking = false;
    const y = window.scrollY || 0;
    const vh = Math.max(window.innerHeight, 1);
    const progress = Math.min(Math.max(y / (vh * 0.9), 0), 1);
    const slowDrift = Math.min(y * 0.035, 36);

    root.style.setProperty('--scroll-p', progress.toFixed(4));
    root.style.setProperty('--scroll-drift', `${slowDrift.toFixed(2)}px`);
  };

  update();
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }, { passive: true });
}

(function () {
  const nav = document.querySelector('nav');
  if (!nav) return;
  let lastScroll = window.scrollY;

  window.addEventListener('scroll', () => {
    const curr = window.scrollY;
    if (curr > lastScroll && curr > 10) {
      nav.classList.add('nav-up');
    } else {
      nav.classList.remove('nav-up');
    }
    lastScroll = curr;
  }, { passive: true });
})();

/* ===== ADVANCED NOTES FUNCTIONS ===== */

let advancedState = {
  notes: [],
  currentNoteId: null,
};

async function loadAdvancedNotes() {
  try {
    const response = await fetch(API.notes, { credentials: 'include' });
    if (!response.ok) return;
    const data = await response.json();
    if (!data.ok) return;
    advancedState.notes = (data.data || []).map(n => ({
      ...n,
      content: n.content || '',
    }));

    // Если в URL есть хэш (#note-123) — открываем эту заметку
    const hash = window.location.hash;
    if (hash && hash.startsWith('#note-')) {
      const noteId = parseInt(hash.replace('#note-', ''), 10);
      if (advancedState.notes.find(n => n.id === noteId)) {
        advancedState.currentNoteId = noteId;
      }
    }

    renderAdvancedNotesList();

    if (advancedState.currentNoteId) {
      selectAdvancedNote(advancedState.currentNoteId);
    }

    // Граф строим после загрузки заметок, чтобы canvas имел размер
    setTimeout(() => {
      if (graphState.canvas) {
        buildGraph();
      } else {
        initGraphVisualization();
      }
    }, 100);

  } catch (err) {
    console.error('Error loading advanced notes:', err);
  }
}

function renderAdvancedNotesList() {
  const list = document.getElementById('advanced-notes-list');
  if (!list) return;

  if (typeof refreshGraph === 'function') refreshGraph();

  if (advancedState.notes.length === 0) {
    list.innerHTML = '<div class="loading">Нет заметок</div>';
    return;
  }

  list.innerHTML = advancedState.notes.map(note => `
    <div class="note-item ${note.id === advancedState.currentNoteId ? 'active' : ''}" 
         style="border-left: 4px solid var(--color-${note.color_tag || 'default'})"
         onclick="selectAdvancedNote(${note.id})">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
        <div style="font-weight: 500;">${escapeHtml(note.title || 'Без названия')}</div>
        ${note.is_pinned ? '<span style="font-size: 12px;">📌</span>' : ''}
      </div>
      <div style="font-size: 12px; color: var(--fg-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-bottom: 4px;">
        ${escapeHtml(note.content ? note.content.substring(0, 60) : 'Пусто')}
      </div>
      ${note.tags && note.tags.length > 0 ? `
        <div style="display: flex; gap: 4px; flex-wrap: wrap;">
          ${note.tags.map(t => `<span style="font-size: 11px; padding: 2px 6px; background: rgba(138, 167, 255, 0.2); border-radius: 3px;">${escapeHtml(t.name)}</span>`).join('')}
        </div>
      ` : ''}
    </div>
  `).join('');
}

function selectAdvancedNote(noteId) {
  const note = advancedState.notes.find(n => n.id === noteId);
  if (!note) return;

  advancedState.currentNoteId = noteId;
  window.location.hash = 'note-' + noteId; // Добавляем хэш в URL
  const editor = document.getElementById('advanced-editor');
  const empty = document.getElementById('advanced-empty');

  if (editor) editor.classList.remove('is-hidden');
  if (empty) empty.classList.add('is-hidden');

  if (document.getElementById('note-title')) {
    document.getElementById('note-title').value = note.title || '';
  }
  if (document.getElementById('note-content')) {
    document.getElementById('note-content').value = note.content || '';
  }

  // Display tags
  const tagsDisplay = document.getElementById('tags-display');
  if (tagsDisplay && note.tags) {
    tagsDisplay.innerHTML = note.tags.map(tag => `
      <span class="tag-badge">
        ${escapeHtml(tag.name || 'Tag')}
        <span class="tag-remove" onclick="removeNoteTag(${tag.id})">×</span>
      </span>
    `).join('');
  }

  // Clear tag input
  const tagInput = document.getElementById('tag-input');
  if (tagInput) tagInput.value = '';

  renderAdvancedNotesList();
}

async function createNewAdvancedNote() {
  if (!state.currentUser) {
    openAuthModal('login');
    return;
  }

  try {
    const response = await fetch(API.notes, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'save',
        ciphertext: ' ',
        title: 'Новая заметка',
        color_tag: 'default',
        is_pinned: 0
      }),
    });
    const data = await response.json();
    if (data.ok && data.data?.id) {
      const newNote = {
        id: data.data.id,
        title: 'Новая заметка',
        content: '',
        tags: [],
        relations: [],
        color_tag: 'default',
        is_pinned: 0,
        is_archived: 0
      };
      advancedState.notes.unshift(newNote);
      selectAdvancedNote(newNote.id);
      renderAdvancedNotesList();
      showToast('Новая заметка создана');
    }
  } catch (err) {
    console.error('Error creating note:', err);
    showToast('Ошибка создания');
  }
}

async function saveAdvancedNote() {
  if (!state.currentUser) return;

  const title = document.getElementById('note-title')?.value || '';
  const content = document.getElementById('note-content')?.value || '';

  if (!advancedState.currentNoteId) return;

  const note = advancedState.notes.find(n => n.id === advancedState.currentNoteId);
  if (!note) return;

  note.title = title;
  note.content = content;

  try {
    const response = await fetch(API.notes, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        action: 'save', 
        ciphertext: note.content || ' ',
        title: note.title || '',
        id: advancedState.currentNoteId,
        color_tag: note.color_tag || 'default',
        is_pinned: note.is_pinned || 0
      }),
    });
    const data = await response.json();
    if (data.ok) {
      showToast('Заметка сохранена');
    } else {
      showToast('Ошибка: ' + (data.error || 'неизвестная'));
    }
  } catch (err) {
    console.error('Error saving note:', err);
    showToast('Ошибка сохранения');
  }
}

async function deleteAdvancedNote() {
  if (!advancedState.currentNoteId) return;

  const note = advancedState.notes.find(n => n.id === advancedState.currentNoteId);
  if (!note || !confirm('Удалить эту заметку?')) return;

  try {
    const response = await fetch(API.notes, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete', id: advancedState.currentNoteId }),
    });
    if (response.ok) {
      advancedState.notes = advancedState.notes.filter(n => n.id !== advancedState.currentNoteId);
      advancedState.currentNoteId = null;
      renderAdvancedNotesList();
      
      const editor = document.getElementById('advanced-editor');
      const empty = document.getElementById('advanced-empty');
      if (editor) editor.classList.add('is-hidden');
      if (empty) empty.classList.remove('is-hidden');
      
      showToast('Заметка удалена');
    }
  } catch (err) {
    console.error('Error deleting note:', err);
    showToast('Ошибка удаления');
  }
}

async function archiveAdvancedNote(archive = true) {
  if (!advancedState.currentNoteId) return;

  try {
    const response = await fetch(API.notes, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        action: 'archive', 
        id: advancedState.currentNoteId,
        archive: archive ? 1 : 0
      }),
    });
    if (response.ok) {
      const note = advancedState.notes.find(n => n.id === advancedState.currentNoteId);
      if (note) note.is_archived = archive ? 1 : 0;
      showToast(archive ? 'Заметка архивирована' : 'Заметка восстановлена');
    }
  } catch (err) {
    console.error('Error archiving note:', err);
  }
}

async function togglePinNote() {
  if (!advancedState.currentNoteId) return;

  const note = advancedState.notes.find(n => n.id === advancedState.currentNoteId);
  if (!note) return;

  note.is_pinned = note.is_pinned ? 0 : 1;
  await saveAdvancedNote();
  renderAdvancedNotesList();
  showToast(note.is_pinned ? 'Закреплено' : 'Откреплено');
}

async function setNoteColor(color) {
  if (!advancedState.currentNoteId) return;

  const note = advancedState.notes.find(n => n.id === advancedState.currentNoteId);
  if (!note) return;

  note.color_tag = color;
  await saveAdvancedNote();
  renderAdvancedNotesList();
}

async function addNoteTag(tagName) {
  if (!advancedState.currentNoteId || !tagName) return;

  try {
    const response = await fetch(API.notes, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        action: 'add_tag',
        note_id: advancedState.currentNoteId,
        tag_name: tagName
      }),
    });
    if (response.ok) {
      await loadAdvancedNotes();
      showToast(`Тег "${tagName}" добавлен`);
    }
  } catch (err) {
    console.error('Error adding tag:', err);
  }
}

async function removeNoteTag(tagId) {
  try {
    const response = await fetch(API.notes, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        action: 'remove_tag',
        tag_id: tagId
      }),
    });
    if (response.ok) {
      await loadAdvancedNotes();
      showToast('Тег удалён');
    }
  } catch (err) {
    console.error('Error removing tag:', err);
  }
}

async function addNoteRelation(targetNoteId, relationType = 'linked', strength = 1) {
  if (!advancedState.currentNoteId) return;

  try {
    const response = await fetch(API.notes, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        action: 'add_relation',
        source_id: advancedState.currentNoteId,
        target_id: targetNoteId,
        relation_type: relationType,
        strength: strength
      }),
    });
    if (response.ok) {
      await loadAdvancedNotes();
      showToast('Связь добавлена');
    }
  } catch (err) {
    console.error('Error adding relation:', err);
  }
}

async function getNoteVersions() {
  if (!advancedState.currentNoteId) return;

  try {
    const response = await fetch(API.notes, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        action: 'get_versions',
        note_id: advancedState.currentNoteId
      }),
    });
    if (response.ok) {
      return await response.json();
    }
  } catch (err) {
    console.error('Error getting versions:', err);
  }
}

async function restoreNoteVersion(versionId) {
  if (!advancedState.currentNoteId) return;

  try {
    const response = await fetch(API.notes, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        action: 'restore_version',
        note_id: advancedState.currentNoteId,
        version_id: versionId
      }),
    });
    if (response.ok) {
      await loadAdvancedNotes();
      selectAdvancedNote(advancedState.currentNoteId);
      showToast('Версия восстановлена');
    }
  } catch (err) {
    console.error('Error restoring version:', err);
  }
}

let touchStart = { x: 0, y: 0 };
let touchEnd = { x: 0, y: 0 };

function initSwipeGestures() {
  const container = document.querySelector('.advanced-container');
  if (!container) return;

  container.addEventListener('touchstart', (e) => {
    touchStart.x = e.changedTouches[0].screenX;
    touchStart.y = e.changedTouches[0].screenY;
  }, false);

  container.addEventListener('touchend', (e) => {
    touchEnd.x = e.changedTouches[0].screenX;
    touchEnd.y = e.changedTouches[0].screenY;
    handleSwipe();
  }, false);

  // Mouse support
  container.addEventListener('mousedown', (e) => {
    touchStart.x = e.screenX;
    touchStart.y = e.screenY;
  });

  container.addEventListener('mouseup', (e) => {
    touchEnd.x = e.screenX;
    touchEnd.y = e.screenY;
    handleSwipe();
  });
}

function handleSwipe() {
  const diff = touchEnd.x - touchStart.x;
  const minSwipeDistance = 50;

  if (Math.abs(diff) < minSwipeDistance) return;

  // Свайп влево - следующая заметка
  if (diff < -minSwipeDistance) {
    const idx = advancedState.notes.findIndex(n => n.id === advancedState.currentNoteId);
    if (idx < advancedState.notes.length - 1) {
      selectAdvancedNote(advancedState.notes[idx + 1].id);
    }
  }
  // Свайп вправо - предыдущая заметка
  else if (diff > minSwipeDistance) {
    const idx = advancedState.notes.findIndex(n => n.id === advancedState.currentNoteId);
    if (idx > 0) {
      selectAdvancedNote(advancedState.notes[idx - 1].id);
    }
  }
}



function escapeHtml(text) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
  return text.replace(/[&<>"']/g, m => map[m]);
}

/* ===== HAND TRACKING WITH MEDIAPIPE ===== */

let handTrackingActive = false;
let handTracker = null;
let handCamera = null;
let handCanvasCtx = null;
let lastGestureTime = 0;
let handDragState = { active: false, node: null, lastX: 0, lastY: 0 };

async function initHandTracking() {
  if (!window.Hands) {
    console.warn('MediaPipe Hands not loaded yet');
    return;
  }

  try {
    handTracker = new Hands({
      locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
      }
    });

    handTracker.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5
    });

    handTracker.onResults(onHandResults);
  } catch (err) {
    console.error('Hand tracking init error:', err);
  }
}

function toggleHandTracking() {
  const overlay = document.getElementById('hand-tracking-overlay');
  const handContainer = document.querySelector('.hand-tracking-container');
  const graphSection = document.querySelector('.advanced-graph');
  const graphCanvas = document.getElementById('graph-canvas');
  if (!overlay) return;

  if (handTrackingActive) {
    // Выключаем: возвращаем паутину на место
    stopHandTracking();
    if (graphSection && graphCanvas && !graphSection.contains(graphCanvas)) {
      // Возвращаем canvas обратно, если был перемещён
      graphSection.appendChild(graphCanvas);
    }
    graphCanvas?.classList.remove('ar-mode');
    if (graphCanvas) {
      graphCanvas.style.cssText = ''; // Сбрасываем все inline стили
    }
  } else {
    // Включаем: переставляем паутину в AR-контейнер
    startHandTracking();
    if (handContainer && graphCanvas) {
      handContainer.appendChild(graphCanvas);
      graphCanvas.classList.add('ar-mode');
      graphCanvas.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;z-index:100;';
    }
  }

  setTimeout(resizeGraphCanvas, 200);
  setTimeout(resizeGraphCanvas, 700);
  setTimeout(resizeGraphCanvas, 1500);
}

async function startHandTracking() {
  const overlay = document.getElementById('hand-tracking-overlay');
  const video = document.getElementById('hand-video');
  const canvas = document.getElementById('hand-canvas');
  const statusDiv = document.getElementById('hand-status');

  if (!overlay || !video || !canvas) return;

  overlay.classList.remove('is-hidden');
  handTrackingActive = true;
  if (statusDiv) statusDiv.textContent = 'Запрос доступа к камере...';

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480, facingMode: 'user' }
    });

    video.srcObject = stream;
    video.playsInline = true;
    await video.play();

    canvas.width = 640;
    canvas.height = 480;
    handCanvasCtx = canvas.getContext('2d');

    if (statusDiv) statusDiv.textContent = 'Камера активна. Покажите руку!';

    if (!handTracker) {
      if (statusDiv) statusDiv.textContent = 'Ошибка: трекер не инициализирован. Перезагрузите страницу.';
      return;
    }

    // Цикл обработки кадров
    const processFrame = async () => {
      if (!handTrackingActive) return;
      if (video.readyState >= 2) {
        await handTracker.send({ image: video });
      }
      requestAnimationFrame(processFrame);
    };
    requestAnimationFrame(processFrame);

  } catch (err) {
    console.error('Camera error:', err);
    if (statusDiv) {
      if (err.name === 'NotAllowedError') {
        statusDiv.textContent = 'Доступ к камере заблокирован. Разрешите в настройках браузера.';
      } else {
        statusDiv.textContent = 'Ошибка: ' + err.message;
      }
    }
    handTrackingActive = false;
  }
}

function stopHandTracking() {
  const overlay = document.getElementById('hand-tracking-overlay');
  const video = document.getElementById('hand-video');

  handTrackingActive = false;

  // Останавливаем поток вебкамеры
  if (video && video.srcObject) {
    video.srcObject.getTracks().forEach(t => t.stop());
    video.srcObject = null;
  }

  if (overlay) overlay.classList.add('is-hidden');
}

function onHandResults(results) {
  if (!handCanvasCtx) return;

  const canvas = document.getElementById('hand-canvas');
  if (!canvas) return;

  // Clear canvas
  handCanvasCtx.clearRect(0, 0, canvas.width, canvas.height);

  if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
    const landmarks = results.multiHandLandmarks[0];

    // Draw hand skeleton
    drawHandSkeleton(landmarks);

    // Detect gestures
    detectHandGestures(landmarks);
  }
}

function drawHandSkeleton(landmarks) {
  const HAND_CONNECTIONS = [
    [0, 1], [1, 2], [2, 3], [3, 4], // thumb
    [0, 5], [5, 6], [6, 7], [7, 8], // index
    [0, 9], [9, 10], [10, 11], [11, 12], // middle
    [0, 13], [13, 14], [14, 15], [15, 16], // ring
    [0, 17], [17, 18], [18, 19], [19, 20] // pinky
  ];

  // Draw connections
  handCanvasCtx.strokeStyle = 'rgba(138, 167, 255, 0.5)';
  handCanvasCtx.lineWidth = 2;

  HAND_CONNECTIONS.forEach(([start, end]) => {
    const p1 = landmarks[start];
    const p2 = landmarks[end];
    handCanvasCtx.beginPath();
    handCanvasCtx.moveTo(p1.x * 640, p1.y * 480);
    handCanvasCtx.lineTo(p2.x * 640, p2.y * 480);
    handCanvasCtx.stroke();
  });

  // Draw joints
  landmarks.forEach((landmark, i) => {
    handCanvasCtx.fillStyle = i === 0 ? '#ff6b6b' : 'rgba(122, 184, 150, 0.8)';
    handCanvasCtx.beginPath();
    handCanvasCtx.arc(landmark.x * 640, landmark.y * 480, 5, 0, Math.PI * 2);
    handCanvasCtx.fill();
  });
}

function detectHandGestures(landmarks) {
  const now = Date.now();
  const wrist = landmarks[0];
  
  // Вспомогательная функция для проверки согнут/выпрямлен палец
  // Идея: если палец выпрямлен, его кончик (tip) дальше от запястья, чем средний сустав (pip)
  const getDist = (p1, p2) => Math.hypot(p1.x - p2.x, p1.y - p2.y);
  const isUp = (tipIdx, pipIdx) => getDist(landmarks[tipIdx], wrist) > getDist(landmarks[pipIdx], wrist);

  const thumbUp = isUp(4, 2); // Для большого MCP сустав (2)
  const fingersUp = [
    isUp(8, 6),   // Указательный
    isUp(12, 10), // Средний
    isUp(16, 14), // Безымянный
    isUp(20, 18)  // Мизинец
  ];

  // ── Обновляем курсор руки на графе ──
  const canvas = graphState.canvas;
  if (canvas) {
    const rect = canvas.getBoundingClientRect();
    const indexTip = landmarks[8];
    const thumbTip = landmarks[4];
    
    // Координаты (с учётом зеркальности камеры)
    const hx = (1 - indexTip.x) * canvas.width;
    const hy = indexTip.y * canvas.height;
    handCursorPos.x = hx;
    handCursorPos.y = hy;

    // Пинч = большой и указательный соприкасаются
    const pinchDist = getDist(thumbTip, indexTip);
    const isPinching = pinchDist < 0.05;
    handCursorPos.pinching = isPinching;

    if (isPinching) {
      if (!handDragState.active) {
        handDragState.active = true;
        handDragState.lastX = hx;
        handDragState.lastY = hy;
        
        const local = toLocal({ x: hx, y: hy });
        const node = graphState.nodes.find(n => {
          const ddx = n.x - local.x, ddy = n.y - local.y;
          return Math.sqrt(ddx * ddx + ddy * ddy) < n.radius + 20;
        });
        
        if (node) {
          handDragState.node = node;
          if (now - lastGestureTime > 700) {
            lastGestureTime = now;
            selectAdvancedNote(node.id);
            showGestureHint('Открыта: ' + node.label.slice(0, 16));
          }
        } else {
          handDragState.node = null;
        }
      } else {
        const dx = hx - handDragState.lastX;
        const dy = hy - handDragState.lastY;
        handDragState.lastX = hx;
        handDragState.lastY = hy;
        
        if (handDragState.node) {
          handDragState.node.x += dx / graphState.transform.scale;
          handDragState.node.y += dy / graphState.transform.scale;
          handDragState.node.vx = 0;
          handDragState.node.vy = 0;
          graphState.dragging = handDragState.node;
        } else {
          graphState.transform.x += dx;
          graphState.transform.y += dy;
        }
      }
    } else {
      handDragState.active = false;
      handDragState.node = null;
      if (graphState.dragging && !graphState.isDraggingView) {
        graphState.dragging = null;
      }
    }
  }

  // Общий кулдаун между сменами жестов
  if (now - lastGestureTime < 800) return;

  const allFingersUp = fingersUp.every(f => f);
  const allFingersDown = !fingersUp.some(f => f);

  // 1. Кулак (все пальцы вниз, большой прижат) — закрыть камеру
  if (allFingersDown && !thumbUp) {
    lastGestureTime = now;
    showGestureHint('Закрытие камеры...');
    setTimeout(() => toggleHandTracking(), 800);
    return;
  }

  // 2. Указательный палец вверх (остальные вниз) — закрепить/открепить
  if (fingersUp[0] && !fingersUp[1] && !fingersUp[2] && !fingersUp[3]) {
    lastGestureTime = now;
    togglePinNote();
    showGestureHint('Закреплено/Откреплено');
    return;
  }

  // 3. Знак мира (указательный и средний вверх) — сохранить
  if (fingersUp[0] && fingersUp[1] && !fingersUp[2] && !fingersUp[3]) {
    lastGestureTime = now;
    saveAdvancedNote();
    showGestureHint('Сохранено!');
    return;
  }

  // 4. Большой палец вверх (класс) — новая заметка
  if (allFingersDown && thumbUp) {
    lastGestureTime = now;
    createNewAdvancedNote();
    showGestureHint('Новая заметка');
    return;
  }

  // Определяем свайпы (по горизонтальному смещению кисти)
  const isSwipeLeft = allFingersUp && landmarks[8].x < wrist.x - 0.2;
  const isSwipeRight = allFingersUp && landmarks[8].x > wrist.x + 0.2;

  // 5. Открытая ладонь (ровная) — Открыть/закрыть паутину
  if (allFingersUp && thumbUp && !isSwipeLeft && !isSwipeRight) {
    if (now - lastGestureTime > 1200) {
      lastGestureTime = now;
      toggleGraphView();
      showGestureHint('Паутина');
      return;
    }
  }

  // 6. Свайп влево
  if (isSwipeLeft) {
    lastGestureTime = now;
    const idx = advancedState.notes.findIndex(n => n.id === advancedState.currentNoteId);
    if (idx < advancedState.notes.length - 1) {
      selectAdvancedNote(advancedState.notes[idx + 1].id);
      showGestureHint('Следующая');
    }
    return;
  }

  // 7. Свайп вправо
  if (isSwipeRight) {
    lastGestureTime = now;
    const idx = advancedState.notes.findIndex(n => n.id === advancedState.currentNoteId);
    if (idx > 0) {
      selectAdvancedNote(advancedState.notes[idx - 1].id);
      showGestureHint('Предыдущая');
    }
    return;
  }
}


function showGestureHint(text) {
  const statusDiv = document.getElementById('hand-status');
  if (statusDiv) {
    const original = statusDiv.textContent;
    statusDiv.textContent = text;
    setTimeout(() => {
      statusDiv.textContent = original;
    }, 1500);
  }
}

/* ===== OBSIDIAN-STYLE GRAPH (ПАУТИНА ЗАМЕТОК) ===== */

let graphState = {
  nodes: [],
  edges: [],
  simulation: null,
  canvas: null,
  ctx: null,
  animFrame: null,
  transform: { x: 0, y: 0, scale: 1 },
  dragging: null,
  hoveredNode: null,
  isDraggingView: false,
  lastMouse: { x: 0, y: 0 },
};

// Курсор руки — обновляется из detectHandGestures
let handCursorPos = { x: -1000, y: -1000, pinching: false };

function initGraphVisualization() {
  const canvas = document.getElementById('network-canvas');
  if (!canvas) return;

  graphState.canvas = canvas;
  graphState.ctx = canvas.getContext('2d');

  // ResizeObserver — точный размер вне зависимости от момента вызова
  const wrap = document.getElementById('graph-canvas');
  if (wrap && typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => resizeGraphCanvas());
    ro.observe(wrap);
  }

  resizeGraphCanvas();
  window.addEventListener('resize', resizeGraphCanvas);

  canvas.addEventListener('mousedown', onGraphMouseDown);
  canvas.addEventListener('mousemove', onGraphMouseMove);
  canvas.addEventListener('mouseup', onGraphMouseUp);
  canvas.addEventListener('wheel', onGraphWheel, { passive: false });
  canvas.addEventListener('click', onGraphClick);
}

function resizeGraphCanvas() {
  const wrap = document.getElementById('graph-canvas');
  const canvas = graphState.canvas;
  if (!wrap || !canvas) return;
  canvas.width = wrap.clientWidth;
  canvas.height = wrap.clientHeight;
  centerGraph();
  drawGraph();
}

function buildGraph() {
  const notes = advancedState.notes;
  const W = graphState.canvas?.width || 300;
  const H = graphState.canvas?.height || 300;

  graphState.nodes = [];
  graphState.edges = [];

  // Если заметок нет, просто рисуем центральный хаб
  // Мы не возвращаемся заранее, чтобы паутина всегда отображалась
  // Центральный узел "Все заметки", чтобы связать всё в одну паутину
  const centerNodeId = 'center-hub';
  graphState.nodes.push({
    id: centerNodeId,
    label: 'Все заметки',
    x: 0,
    y: 0,
    vx: 0, vy: 0,
    radius: 18,
    color: '#a78bfa',
    pinned: true,
    archived: false,
    isCenter: true
  });

  // Узлы — каждая заметка
  notes.forEach((note, i) => {
    graphState.nodes.push({
      id: note.id,
      label: note.title || 'Без названия',
      x: (Math.random() - 0.5) * W * 0.6,
      y: (Math.random() - 0.5) * H * 0.6,
      vx: 0, vy: 0,
      radius: 10 + Math.min((note.content?.length || 0) / 80, 14),
      color: colorForTag(note.color_tag),
      pinned: note.is_pinned,
      archived: note.is_archived,
    });

    // Связываем каждую заметку с центром, чтобы образовалась единая паутина
    graphState.edges.push({ source: centerNodeId, target: note.id });

    // Если есть пользовательские связи, добавляем и их
    if (note.relations && note.relations.length > 0) {
      note.relations.forEach(rel => {
        const src = rel.source_note_id;
        const tgt = rel.target_note_id;
        if (!graphState.edges.find(e =>
          (e.source === src && e.target === tgt) ||
          (e.source === tgt && e.target === src)
        )) {
          graphState.edges.push({ source: src, target: tgt });
        }
      });
    } else if (i > 0) {
      // Дополнительно связываем с предыдущей заметкой для более густой паутины
      graphState.edges.push({ source: notes[i-1].id, target: note.id });
    }
  });

  startSimulation();
}

function colorForTag(tag) {
  const map = {
    red: '#f87171', blue: '#60a5fa', green: '#4ade80',
    yellow: '#fbbf24', purple: '#a78bfa', default: '#94a3b8'
  };
  return map[tag] || map.default;
}

function startSimulation() {
  if (graphState.animFrame) cancelAnimationFrame(graphState.animFrame);

  let tick = 0;
  const run = () => {
    if (tick < 300) {
      simulateForces();
      tick++;
    }
    drawGraph();
    graphState.animFrame = requestAnimationFrame(run);
  };
  run();
}

function simulateForces() {
  const nodes = graphState.nodes;
  const edges = graphState.edges;
  const W = graphState.canvas?.width || 300;
  const H = graphState.canvas?.height || 300;
  const alpha = 0.08;

  // Отталкивание узлов
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const dx = nodes[j].x - nodes[i].x;
      const dy = nodes[j].y - nodes[i].y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const force = Math.min(3000 / (dist * dist), 4);
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      nodes[i].vx -= fx;
      nodes[i].vy -= fy;
      nodes[j].vx += fx;
      nodes[j].vy += fy;
    }
  }

  // Притяжение по рёбрам
  edges.forEach(edge => {
    const src = nodes.find(n => n.id === edge.source);
    const tgt = nodes.find(n => n.id === edge.target);
    if (!src || !tgt) return;
    const dx = tgt.x - src.x;
    const dy = tgt.y - src.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    const target = 120;
    const force = (dist - target) * 0.015;
    const fx = (dx / dist) * force;
    const fy = (dy / dist) * force;
    src.vx += fx; src.vy += fy;
    tgt.vx -= fx; tgt.vy -= fy;
  });

  // Притяжение к центру
  nodes.forEach(n => {
    n.vx += (W / 2 - n.x) * 0.002;
    n.vy += (H / 2 - n.y) * 0.002;
  });

  // Применение скорости
  nodes.forEach(n => {
    if (n === graphState.dragging) return;
    n.vx *= 0.85; n.vy *= 0.85;
    n.x += n.vx * alpha;
    n.y += n.vy * alpha;
  });
}

function drawGraph() {
  const { canvas, ctx, nodes, edges, transform, hoveredNode } = graphState;
  if (!ctx || !canvas) return;
  const W = canvas.width, H = canvas.height;

  ctx.clearRect(0, 0, W, H);

  // Фон (не рисуем в AR-режиме, чтобы было видно камеру)
  const graphCanvasEl = document.getElementById('graph-canvas');
  const isAR = graphCanvasEl && graphCanvasEl.classList.contains('ar-mode');
  if (!isAR) {
    ctx.fillStyle = 'rgba(10, 10, 18, 0.96)';
    ctx.fillRect(0, 0, W, H);
  }

  ctx.save();
  ctx.translate(transform.x, transform.y);
  ctx.scale(transform.scale, transform.scale);

  // Рёбра
  edges.forEach(edge => {
    const src = nodes.find(n => n.id === edge.source);
    const tgt = nodes.find(n => n.id === edge.target);
    if (!src || !tgt) return;
    const isActive = hoveredNode &&
      (hoveredNode.id === edge.source || hoveredNode.id === edge.target);

    ctx.beginPath();
    ctx.moveTo(src.x, src.y);
    ctx.lineTo(tgt.x, tgt.y);
    ctx.strokeStyle = isActive
      ? 'rgba(167,139,250,0.8)'
      : 'rgba(167,139,250,0.35)'; // Ярче и фиолетовее
    ctx.lineWidth = isActive ? 2.5 : 1.2; // Толще
    ctx.stroke();
  });

  // Узлы
  nodes.forEach(node => {
    const isActive = node.id === advancedState.currentNoteId;
    const isHovered = node === hoveredNode;
    const r = node.radius;

    // Свечение
    if (isActive || isHovered) {
      const grd = ctx.createRadialGradient(node.x, node.y, r * 0.5, node.x, node.y, r * 2.5);
      grd.addColorStop(0, isActive ? 'rgba(167,139,250,0.35)' : 'rgba(255,255,255,0.12)');
      grd.addColorStop(1, 'transparent');
      ctx.beginPath();
      ctx.arc(node.x, node.y, r * 2.5, 0, Math.PI * 2);
      ctx.fillStyle = grd;
      ctx.fill();
    }

    // Круг узла
    ctx.beginPath();
    ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
    ctx.fillStyle = isActive ? '#a78bfa' : node.color;
    ctx.globalAlpha = node.archived ? 0.4 : 1;
    ctx.fill();
    ctx.globalAlpha = 1;

    // Обводка активного
    if (isActive) {
      ctx.strokeStyle = '#e9d5ff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Иконка закреплённой
    if (node.pinned) {
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(node.x + r * 0.7, node.y - r * 0.7, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Подпись
    if (isHovered || isActive || graphState.transform.scale > 0.7) {
      ctx.fillStyle = isActive ? '#e9d5ff' : '#cbd5e1';
      ctx.font = `${isActive ? 600 : 400} ${Math.max(11, 12 / graphState.transform.scale)}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(
        node.label.length > 20 ? node.label.slice(0, 18) + '…' : node.label,
        node.x, node.y + r + 14
      );
    }
  });

  ctx.restore();

  // Курсор руки
  drawHandCursor(ctx, W, H);
}

function drawHandCursor(ctx, W, H) {
  if (typeof handTrackingActive === 'undefined' || !handTrackingActive) return;
  
  const { x, y, pinching } = handCursorPos;
  if (x < 0 || x > W) return;

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, pinching ? 14 : 20, 0, Math.PI * 2);
  ctx.strokeStyle = pinching
    ? 'rgba(167,139,250,1)'
    : 'rgba(167,139,250,0.6)';
  ctx.lineWidth = pinching ? 3 : 1.5;
  ctx.shadowBlur = pinching ? 20 : 8;
  ctx.shadowColor = 'rgba(167,139,250,0.8)';
  ctx.stroke();

  // Крестик в центре
  ctx.strokeStyle = pinching ? '#e9d5ff' : 'rgba(167,139,250,0.5)';
  ctx.lineWidth = 1;
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.moveTo(x - 6, y); ctx.lineTo(x + 6, y);
  ctx.moveTo(x, y - 6); ctx.lineTo(x, y + 6);
  ctx.stroke();
  ctx.restore();
}

function centerGraph() {
  const canvas = graphState.canvas;
  if (!canvas) return;
  graphState.transform = { x: canvas.width / 2, y: canvas.height / 2, scale: 1 };
}

// ── Взаимодействие мышью ──

function onGraphMouseDown(e) {
  const pos = canvasPos(e);
  const node = nodeAt(pos);
  if (node) {
    graphState.dragging = node;
  } else {
    graphState.isDraggingView = true;
  }
  graphState.lastMouse = pos;
}

function onGraphMouseMove(e) {
  const pos = canvasPos(e);
  const dx = pos.x - graphState.lastMouse.x;
  const dy = pos.y - graphState.lastMouse.y;
  graphState.lastMouse = pos;

  if (graphState.dragging) {
    graphState.dragging.x += dx / graphState.transform.scale;
    graphState.dragging.y += dy / graphState.transform.scale;
    graphState.dragging.vx = 0;
    graphState.dragging.vy = 0;
  } else if (graphState.isDraggingView) {
    graphState.transform.x += dx;
    graphState.transform.y += dy;
  } else {
    const local = toLocal(pos);
    graphState.hoveredNode = graphState.nodes.find(n => {
      const ddx = n.x - local.x, ddy = n.y - local.y;
      return Math.sqrt(ddx * ddx + ddy * ddy) < n.radius + 6;
    }) || null;
    const hint = document.getElementById('graph-hint');
    if (hint) hint.textContent = graphState.hoveredNode
      ? graphState.hoveredNode.label
      : '';
    graphState.canvas.style.cursor = graphState.hoveredNode ? 'pointer' : 'default';
  }
}

function onGraphMouseUp() {
  graphState.dragging = null;
  graphState.isDraggingView = false;
}

function onGraphWheel(e) {
  e.preventDefault();
  const delta = e.deltaY > 0 ? 0.9 : 1.1;
  graphState.transform.scale = Math.min(Math.max(graphState.transform.scale * delta, 0.15), 4);
}

function onGraphClick(e) {
  const pos = canvasPos(e);
  const local = toLocal(pos);
  const node = graphState.nodes.find(n => {
    const ddx = n.x - local.x, ddy = n.y - local.y;
    return Math.sqrt(ddx * ddx + ddy * ddy) < n.radius + 6;
  });
  if (node) selectAdvancedNote(node.id);
}

function canvasPos(e) {
  const rect = graphState.canvas.getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}

function toLocal(pos) {
  const { x, y, scale } = graphState.transform;
  return {
    x: (pos.x - x) / scale,
    y: (pos.y - y) / scale,
  };
}

function nodeAt(pos) {
  const local = toLocal(pos);
  return graphState.nodes.find(n => {
    const ddx = n.x - local.x, ddy = n.y - local.y;
    return Math.sqrt(ddx * ddx + ddy * ddy) < n.radius + 8;
  }) || null;
}

function toggleGraphView() {
  const wrap = document.querySelector('.advanced-graph');
  if (!wrap) return;
  wrap.classList.toggle('graph-collapsed');
  setTimeout(resizeGraphCanvas, 300);
}

// ── Обновление графа при смене заметок ──

function refreshGraph() {
  buildGraph();
}
