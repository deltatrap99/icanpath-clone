import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';

// Admin-issued school and teacher accounts for schools backed by saved assessments.
const memory = new Map();
const sessionMemory = new Map();
const context = vm.createContext({
  window: {}, crypto: webcrypto, URL, URLSearchParams, console, Date, Math, Set, Map, Blob,
  localStorage: { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, String(value)), removeItem: key => memory.delete(key) },
  sessionStorage: { getItem: key => sessionMemory.get(key) ?? null, setItem: (key, value) => sessionMemory.set(key, String(value)), removeItem: key => sessionMemory.delete(key) },
  document: { addEventListener() {} },
});
for (const file of ['demo-core.js', 'audio-manifest.js', 'demo-assessment.js', 'portal-accounts.js', 'demo-staff.js', 'option-2/school-evidence.js', 'option-2/school-analysis.js', 'option-2/school-service.js']) vm.runInContext(readFileSync(new URL('../src/' + file, import.meta.url), 'utf8'), context, { filename: file });
const D = context.window.ICanDemo, service = context.window.ICanSchoolService;
const req = async (path, method = 'GET', body) => (await D.request(path, { method, body })).data;
const fails = async (path, method, body, code) => { try { await D.request(path, { method, body }); } catch (error) { assert.equal(error.code, code); return error; } assert.fail('Expected ' + code); };

await fails('/api/admin/portal-accounts?school_id=GE001', 'GET', undefined, 'unauthorized');
await req('/api/staff/login', 'POST', { username: 'staff', password: 'demo123' });
await fails('/api/admin/portal-accounts?school_id=GE001', 'GET', undefined, 'forbidden');
await req('/api/staff/login', 'POST', { username: 'admin', password: 'demo123' });

// Classes come from the school's own saved assessments. 6A1 and 6a1 are one class.
const listed = await req('/api/admin/portal-accounts?school_id=GE001');
assert.deepEqual([...listed.classes], ['7A2', '8A1', '10A1', '11A2']);
await fails('/api/admin/portal-accounts?school_id=NOPE', 'GET', undefined, 'school_not_found');
const demoClasses = (await req('/api/admin/portal-accounts?school_id=HY-SCHOOL-DEMO')).classes;
assert.equal(demoClasses.length, 9);
assert(demoClasses.includes('10 Lí') && demoClasses.includes('12 Toán'));

const created = await req('/api/admin/portal-accounts', 'POST', { action: 'create', school_id: 'GE001', username: 'gv.ge', classes: ['8a1', '10A1', '7a2'] });
assert.deepEqual([...created.account.classes], ['7A2', '8A1', '10A1']);
assert.ok(created.password && created.password.length >= 12);
assert.equal(created.account.pass_hash, undefined);
assert(!JSON.stringify(D.db.portal_accounts).includes(created.password), 'Passwords are stored only as hashes');
assert.equal((await req('/api/admin/portal-accounts?school_id=GE001')).accounts.some(account => 'pass_hash' in account), false);
await fails('/api/admin/portal-accounts', 'POST', { action: 'create', school_id: 'GE001', username: 'gv.ge', classes: ['7A2'] }, 'account_exists');
await fails('/api/admin/portal-accounts', 'POST', { action: 'create', school_id: 'GE001', username: 'gv.sai', classes: ['9Z9'] }, 'unknown_class');
await fails('/api/admin/portal-accounts', 'POST', { action: 'create', school_id: 'GE001', username: 'gv.rong', classes: [] }, 'classes_required');
await fails('/api/admin/portal-accounts', 'POST', { action: 'explode', school_id: 'GE001', username: 'gv.ge' }, 'invalid_action');
const byGrade = await req('/api/admin/portal-accounts', 'POST', { action: 'create', school_id: 'GE001', username: 'gv.khoi10', grade: 10 });
assert.deepEqual([...byGrade.account.classes], ['10A1']);

// The teacher sees every assigned class, with their real results, and nothing else.
const viewer = service.login('gv.ge', created.password);
assert.deepEqual([...viewer.classes], ['7A2', '8A1', '10A1']);
const report = service.report();
assert.equal(report.school.name, 'Galaxy Education');
assert.equal(report.summary.total, 3);
assert.equal(report.summary.classes, 3);
assert.deepEqual(Array.from(report.students, student => student.class_name).sort(), ['10A1', '7A2', '8A1']);
assert.equal(service.report({ class_name: '10a1' }).summary.total, 1);
assert.throws(() => service.report({ class_name: '11A2' }), error => error.code === 'forbidden');
assert.throws(() => service.report({ school_id: 'GE002' }), error => error.code === 'forbidden');
service.logout();

// Reset, update and revoke are recorded in the audit log, and a revoked account cannot sign in.
const renewed = await req('/api/admin/portal-accounts', 'POST', { action: 'reset', school_id: 'GE001', username: 'gv.ge' });
assert.notEqual(renewed.password, created.password);
assert.throws(() => service.login('gv.ge', created.password), error => error.code === 'invalid_credentials');
await req('/api/admin/portal-accounts', 'POST', { action: 'update', school_id: 'GE001', username: 'gv.ge', classes: '11a2' });
assert.deepEqual([...service.login('gv.ge', renewed.password).classes], ['11A2']);
await fails('/api/admin/portal-accounts', 'POST', { action: 'reset', school_id: 'GE002', username: 'gv.ge' }, 'account_not_found');
await req('/api/admin/portal-accounts', 'POST', { action: 'revoke', school_id: 'GE001', username: 'gv.ge' });
assert.equal(service.session(), null);
assert.throws(() => service.login('gv.ge', renewed.password), error => error.code === 'invalid_credentials');
const actions = (await req('/api/admin/audit')).events.map(event => event.action);
for (const action of ['portal_create', 'portal_reset', 'portal_update', 'portal_revoke']) assert(actions.includes(action), action + ' must be audited');

// The Hưng Yên demo school can also receive teachers with several classes.
const demo = await req('/api/admin/portal-accounts', 'POST', { action: 'create', school_id: 'HY-SCHOOL-DEMO', username: 'co.hoa', classes: '10 Lí, 11 Toán, 12 Anh' });
service.login('co.hoa', demo.password);
assert.equal(service.report().summary.total, 96);
console.log('Portal account checks passed: admin-only API, classes from saved assessments, case-insensitive class names, multi-class teachers with real results, hashed passwords, reset, update, revoke and audit.');
