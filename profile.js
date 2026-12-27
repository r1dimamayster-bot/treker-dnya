'use strict';

const passwordHint = 'Щонайменше 12 символів. Можна використати фразу з кількох слів.';
const passwordError = 'Не вдалося обробити пароль. Відкрий сайт через HTTPS в оновленому браузері.';
const validPassword = value => [...value.trim()].length >= 12;
const hexBytes = buffer => Array.from(new Uint8Array(buffer), n => n.toString(16).padStart(2,'0')).join('');
const pwIsLegacy = value => /^(?:[a-f0-9]{64}|pb2\$)/.test(value);

async function pwHash(password, stored = '') {
  const encode = text => new TextEncoder().encode(text);
  const salt = stored ? stored.split('$')[1] : hexBytes(crypto.getRandomValues(new Uint8Array(16)));
  const legacy = stored.startsWith('pb2$');
  const key = await crypto.subtle.importKey('raw', encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({
    name: 'PBKDF2', hash: 'SHA-256', salt: encode('td1' + salt),
    iterations: legacy ? 120000 : 600000
  }, key, 256);
  return `${legacy ? 'pb2' : 'pb3'}$${salt}$${hexBytes(bits)}`;
}

async function pwVerify(password, stored) {
  if (!stored) return false;
  if (/^pb[23]\$[a-f0-9]{32}\$[a-f0-9]{64}$/.test(stored))
    return await pwHash(password, stored) === stored;
  if (!/^[a-f0-9]{64}$/.test(stored)) return false;
  const bytes = new TextEncoder().encode('tk' + password + 'v1');
  return hexBytes(await crypto.subtle.digest('SHA-256', bytes)) === stored;
}

function checkStore(store) {
  const record = value => value && typeof value === 'object' && !Array.isArray(value);
  if (!record(store?.accounts)) return false;
  return Object.entries(store.accounts).every(([id, account]) => {
    const data = account?.data;
    return /^[a-z0-9_-]+$/i.test(id) && !(id in Object.prototype) &&
      record(account?.profile) && record(data) && Array.isArray(data.tasks) &&
      data.tasks.every(t => typeof t?.name === 'string' && (t.date || Array.isArray(t.days))) &&
      ['notes','temp','dreams'].every(k => data[k] == null || Array.isArray(data[k])) &&
      ['game','log'].every(k => data[k] == null || record(data[k]));
  });
}
