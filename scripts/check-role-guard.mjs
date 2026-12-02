import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';

// One signed-in role at a time: school or teacher, GE staff and student never overlap in a tab.
const memory = new Map(), sessionMemory = new Map();
const context = vm.createContext({
  window: {}, crypto: webcrypto, URL, URLSearchParams, console, Date, Math, Set, Map, Blob,
  localStorage: { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, String(value)), removeItem: key => memory.delete(key) },
  sessionStorage: { getItem: key => sessionMemory.get(key) ?? null, setItem: (key, value) => sessionMemory.set(key, String(value)), removeItem: key => sessionMemory.delete(key) },
  document: { addEventListener() {} },
});
context.window.localStorage = context.localStorage;
for (const file of ['demo-core.js', 'audio-manifest.js', 'demo-assessment.js', 'portal-accounts.js', 'demo-staff.js', 'option-2/school-evidence.js', 'option-2/school-analysis.js', 'option-2/school-service.js', 'role-guard.js']) vm.runInContext(readFileSync(new URL('../src/' + file, import.meta.url), 'utf8'), context, { filename: file });
const { ICanRoles: roles, ICanSchoolService: service, ICanDemo: D } = context.window;

assert.deepEqual([...roles.active()], [], 'nobody is signed in at first');
assert.equal(roles.roleOfRoute('join'), 'student');
assert.equal(roles.roleOfRoute('r'), 'student');
assert.equal(roles.roleOfRoute('school-portal'), 'school');
assert.equal(roles.roleOfRoute('staff'), 'staff');
assert.equal(roles.roleOfRoute('dieu-khoan'), null, 'legal pages are open to every role');
assert.equal(roles.conflict(null), null);
assert.equal(roles.roleOfRoute('r', 'demo-result'), null, 'the sample report belongs to no role');
assert.equal(roles.roleOfRoute('r', 'some-token'), 'student');

// Marking a student without a test session on this device signs nobody in, for example after reading a result link or the sample report.
roles.markStudent();
assert.deepEqual([...roles.active()], []);
assert.equal(roles.conflict('school'), null);
assert.equal(roles.conflict('staff'), null);
roles.signOut('student');

// A school account blocks the student and staff areas until it signs out.
service.login('chuyenhungyen', 'demo123');
assert.deepEqual([...roles.active()], ['school']);
assert.equal(roles.conflict('student'), 'school');
assert.equal(roles.conflict('staff'), 'school');
assert.equal(roles.conflict('school'), null, 'the same role is never blocked');
assert.equal(roles.conflict(null), null);
roles.signOut('school');
assert.equal(service.session(), null);
assert.equal(roles.conflict('student'), null);

// A student on this tab blocks the school and staff areas, and signing out of the student role clears the flag only.
memory.set('ip_session', 'session-token');
roles.markStudent();
assert.equal(roles.conflict('school'), 'student');
assert.equal(roles.conflict('staff'), 'student');
roles.signOut('student');
assert.equal(roles.conflict('school'), null);

// Staff is blocked from the student and school areas, and signing out ends the staff session.
await D.request('/api/staff/login', { method: 'POST', body: { username: 'staff', password: 'demo123' } });
assert.equal(roles.conflict('student'), 'staff');
assert.equal(roles.conflict('school'), 'staff');
roles.signOut('staff');
assert.equal(D.db.me, null);
assert.equal(roles.conflict('school'), null);
// The state is shared by every tab: a role signed in on one tab blocks the other roles on any tab, and expires on its own.
service.login('chuyenhungyen', 'demo123');
assert(memory.has('ip_school_session_v1'), 'the school session is stored where every tab can see it');
assert.equal(roles.conflict('student'), 'school');
roles.signOut('school');
roles.markStudent();
assert(Number(memory.get('ip_role_student')) > Date.now());
memory.set('ip_role_student', String(Date.now() - 1));
assert.equal(roles.conflict('school'), null, 'a student role that has expired no longer blocks anything');
console.log('role guard checks passed');
