import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';

// Full report gate: phone format, one-time codes (expiry, five tries, replacement) and the unlock flag.
const memory = new Map();
let clock = 1_000_000;
const RealDate = Date;
class FakeDate extends RealDate { static now() { return clock; } }
const context = vm.createContext({
  window: {}, crypto: webcrypto, console, Date: FakeDate, Math, Set, Map, Uint32Array,
  localStorage: { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, String(value)) },
});
vm.runInContext(readFileSync(new URL('../src/detail-request.js', import.meta.url), 'utf8'), context, { filename: 'detail-request.js' });
const gate = context.window.ICanDetailRequest;

for (const good of ['0912345678', '0912 345 678', '+84912345678', '84 912.345.678', '0386-123-456']) assert(gate.PHONE.test(good.replace(/[\s.\-()]/g, '')), good);
for (const bad of ['', '12345', '0212345678', '09123456', '091234567890', 'abcdefghij']) assert(!gate.PHONE.test(bad), bad);
assert.equal(gate.mask('+84912345678'), '091 *** 678');

assert.equal(gate.isUnlocked('t1'), false);
assert.equal(gate.checkCode('t1', '123456').ok, false, 'no code was sent yet');

const code = gate.sendCode('t1', 'sms', '0912345678');
assert.match(code, /^\d{6}$/);
let wrong = code === '000000' ? '111111' : '000000';
const miss = gate.checkCode('t1', wrong);
assert.equal(miss.ok, false); assert.match(miss.error, /còn 4 lần/);
const hit = gate.checkCode('t1', ' ' + code.slice(0, 3) + ' ' + code.slice(3));
assert.equal(hit.ok, true); assert.equal(hit.entry.channel, 'sms');
assert.equal(gate.checkCode('t1', code).ok, false, 'a code works once');

// Five wrong tries lock the code, a new one replaces it.
const second = gate.sendCode('t2', 'zns', '0386123456');
wrong = second === '000000' ? '111111' : '000000';
for (let i = 0; i < 5; i++) assert.equal(gate.checkCode('t2', wrong).ok, false);
assert.match(gate.checkCode('t2', second).error, /sai quá 5 lần/);
const third = gate.sendCode('t2', 'zns', '0386123456');
assert.equal(gate.checkCode('t2', third).ok, true);

// Codes expire after five minutes.
const fourth = gate.sendCode('t3', 'sms', '0912345678');
clock += 5 * 60 * 1000 + 1;
assert.match(gate.checkCode('t3', fourth).error, /hết hạn/);

// Codes belong to one report only.
const fifth = gate.sendCode('t4', 'sms', '0912345678');
assert.equal(gate.checkCode('t5', fifth).ok, false);
console.log('detail request checks passed');
