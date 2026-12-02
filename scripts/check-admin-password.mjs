import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pbkdf2Sync, randomBytes } from 'node:crypto';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';

// The root admin password: demo password without a secret file, PBKDF2 hash with one, other accounts unchanged.
const memory = new Map();
const context = vm.createContext({
  window: {}, crypto: webcrypto, TextEncoder, URL, URLSearchParams, console, Date, Math, Set, Map, Blob, Uint8Array,
  localStorage: { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, String(value)), removeItem: key => memory.delete(key) },
  document: { addEventListener() {} },
});
context.window.localStorage = context.localStorage;
for (const file of ['demo-core.js', 'audio-manifest.js', 'demo-assessment.js', 'portal-accounts.js', 'demo-staff.js']) vm.runInContext(readFileSync(new URL('../src/' + file, import.meta.url), 'utf8'), context, { filename: file });
const D = context.window.ICanDemo;
const login = (username, password) => D.request('/api/staff/login', { method: 'POST', body: { username, password } });
const rejected = async (username, password) => { try { await login(username, password); } catch (error) { assert.equal(error.code, 'invalid_credentials'); return; } assert.fail(`${username} should be refused`); };

// No secret file: the admin keeps the demo password.
assert.equal((await login('admin', 'demo123')).data.role, 'admin');
D.db.me = null;

// With a secret file only the real password works for admin, and the stored value is a hash.
const password = 'Một-mật-khẩu-thử-nghiệm-2026';
const salt = randomBytes(16);
const iterations = 1000;
context.window.ICanAdminSecret = { salt: salt.toString('hex'), iterations, hash: pbkdf2Sync(password, salt, iterations, 32, 'sha256').toString('hex') };
await rejected('admin', 'demo123');
await rejected('admin', '');
await rejected('admin', password + ' ');
await rejected('admin', password.toLowerCase());
assert.equal((await login('admin', password)).data.role, 'admin');
assert.equal(D.db.me.role, 'admin');
assert(!JSON.stringify(context.window.ICanAdminSecret).includes(password), 'the secret never holds the password');
D.db.me = null;
assert.equal((await login('ADMIN', password)).data.role, 'admin', 'the user name ignores case');
D.db.me = null;

// Other demo accounts still use the demo password, and the admin password opens nothing else.
assert.equal((await login('staff', 'demo123')).data.role, 'staff');
D.db.me = null;
await rejected('staff', password);
console.log('Admin password checks passed: demo password without a secret file, PBKDF2 hash with one, wrong and empty passwords refused, other accounts unchanged.');
