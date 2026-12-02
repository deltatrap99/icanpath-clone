import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../src/option-2/school-service.js', import.meta.url), 'utf8');
const evidenceSource = await readFile(new URL('../src/option-2/school-evidence.js', import.meta.url), 'utf8');
const analysisSource = await readFile(new URL('../src/option-2/school-analysis.js', import.meta.url), 'utf8');
const accountsSource = await readFile(new URL('../src/portal-accounts.js', import.meta.url), 'utf8');
// One shared store stands in for the browser's saved demo data, so reloads keep the accounts.
const demoStore = { db: {}, save() {} };
const storage = new Map([['ip_session', 'existing-assessment-session']]);
let now = Date.parse('2026-11-17T08:00:00Z'), blockedWrites = false;
class Clock extends Date { static now() { return now; } }
const sessionStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => { if (blockedWrites) throw new Error('Storage unavailable'); storage.set(key, value); },
  removeItem: key => storage.delete(key),
};
function boot() { const context = vm.createContext({ window: { ICanDemo: demoStore }, sessionStorage, Date: Clock }); for (const module of [evidenceSource, analysisSource, accountsSource, source]) vm.runInContext(module, context); return context.window.ICanSchoolService; }
const service = boot();
assert.equal(service.session(), null);
assert.throws(() => service.report(), error => error.code === 'unauthorized');
assert.throws(() => service.teacherAccounts(), error => error.code === 'forbidden');
assert.throws(() => service.login('chuyenhungyen', 'incorrect'), error => error.code === 'invalid_credentials');
assert.equal(service.session(), null);
blockedWrites = true;
assert.throws(() => service.login('chuyenhungyen', 'demo123'));
assert.equal(service.session(), null, 'A failed save must not grant a school session');
blockedWrites = false;
service.login(' CHUYENHUNGYEN ', 'demo123');
assert.equal(service.session().school.name, 'THPT Chuyên Hưng Yên');
assert.equal(service.session().role, 'school');
assert(!JSON.stringify([...storage]).includes('demo123'), 'Saved sessions must not contain passwords');
const whole = service.report();
assert.equal(whole.summary.total, 288);
assert.equal(whole.summary.classes, 9);
assert.equal(new Set(whole.students.map(student => student.id)).size, 288);
assert.equal(whole.students.filter(student => student.name === 'Bồ Quốc Tuấn').length, 1);
assert.equal(whole.students[0].name, 'Bồ Quốc Tuấn');
assert.equal(whole.students[0].score, 96.8);
assert.equal(whole.students[0].rank, 1);
assert.equal([10, 11, 12].reduce((total, grade) => total + service.report({ grade }).summary.total, 0), 288);
const classroom = service.report({ grade: 10, class_name: '10 Lí' });
assert.equal(classroom.summary.total, 32);
assert.equal(classroom.summary.classes, 1);
assert(classroom.students.every(student => student.grade === 10 && student.class_name === '10 Lí'));
assert.equal(classroom.students[0].name, 'Bồ Quốc Tuấn');
assert.equal(classroom.levels.reduce((sum, item) => sum + item.count, 0), 32);
assert.equal(classroom.histogram.reduce((sum, item) => sum + item.count, 0), 32);
assert.equal(classroom.summary.average, Math.round(classroom.students.reduce((sum, student) => sum + student.score, 0) / 32 * 10) / 10);
for (const student of whole.students) {
  assert.equal(student.overall.score, Math.round(Object.values(student.skills).reduce((sum, skill) => sum + skill.score, 0) / 4 * 10) / 10);
  assert(Object.values(student.skills).every(skill => skill.score >= 0 && skill.score <= 100 && service.levels.includes(skill.cefr)));
}
for (const skill of ['L', 'R', 'S', 'W']) {
  const data = service.report({ class_name: '10 Lí', skill });
  assert.equal(data.students[0].name, 'Bồ Quốc Tuấn');
  assert(data.students.every(student => student.score === student.skills[skill].score && student.cefr === student.skills[skill].cefr));
  assert.equal(data.histogram.reduce((sum, item) => sum + item.count, 0), 32);
}
for (const item of classroom.levels) assert.equal(service.page(classroom.students, { level: item.level }).total, item.count);
assert.equal(service.page(classroom.students, { search: 'bo quoc tuan' }).total, 1);
assert.equal(service.page(classroom.students, { search: 'bo quoc tuan', level: 'A1' }).total, 0);
const finalPage = service.page(classroom.students, { current: 4 });
assert.equal(finalPage.students.length, 2);
assert.equal(finalPage.start, 31);
assert.equal(finalPage.end, 32);
assert.equal(service.page(classroom.students, { current: 999 }).current, 4);
const empty = service.page(classroom.students, { search: 'no matching student' });
assert.equal(empty.total, 0); assert.equal(empty.start, 0); assert.equal(empty.end, 0);
for (const score of new Set(whole.students.map(student => student.score))) assert.equal(new Set(whole.students.filter(student => student.score === score).map(student => student.rank)).size, 1, 'Equal scores must have equal ranks');
classroom.students[0].name = 'Changed externally';
classroom.students[0].skills.L.score = 0;
assert.equal(service.report({ class_name: '10 Lí' }).students[0].name, 'Bồ Quốc Tuấn');
assert.equal(service.report({ class_name: '10 Lí' }).students[0].skills.L.score, 98);
assert.throws(() => service.report({ school_id: 'another-school' }), error => error.code === 'forbidden');
assert.throws(() => service.report({ grade: 9 }));
assert.throws(() => service.report({ grade: 10, class_name: '11 Lí' }));
assert.throws(() => service.report({ class_name: 'Unknown class' }));
assert.throws(() => service.report({ skill: 'unknown' }));
assert.equal(boot().report({ class_name: '10 Lí' }).summary.total, 32, 'Reloads retain the school session and reproduce the same cohort');

const teachers = service.teacherAccounts();
const assignedClasses = ['10 Lí', '10 Toán', '10 Anh', '11 Lí', '11 Toán', '11 Anh', '12 Lí', '12 Toán', '12 Anh'];
assert.deepEqual(Array.from(teachers, teacher => teacher.class_name), assignedClasses);
assert(teachers.every(teacher => teacher.password === undefined && teacher.pass_hash === undefined), 'The directory must never expose passwords or hashes');
// Passwords cannot be read back, so each teacher receives a fresh one that is shown only once.
const passwords = new Map(teachers.map(teacher => [teacher.username, service.resetTeacherPassword(teacher.username).password]));
assert.equal(new Set(passwords.values()).size, teachers.length);
assert(!JSON.stringify(demoStore.db).includes([...passwords.values()][0]), 'Stored accounts must not contain a password');
assert.throws(() => service.login('gv01', 'demo123'), error => error.code === 'invalid_credentials');
assert.throws(() => service.login('gv01', passwords.get('gv02')), error => error.code === 'invalid_credentials');
assert.equal(service.session().role, 'school', 'An invalid login must not change the active role');
for (const [index, teacher] of teachers.entries()) {
  assert.equal(teacher.username, 'gv' + String(index + 1).padStart(2, '0'));
  assert.equal(teacher.grade, Number(assignedClasses[index].slice(0, 2)));
  const viewer = service.login(' ' + teacher.username.toUpperCase() + ' ', passwords.get(teacher.username));
  assert.equal(viewer.school.name, whole.school.name);
  assert.equal(viewer.role, 'teacher');
  assert.equal(viewer.class_name, assignedClasses[index]);
  assert.equal(viewer.account, teacher.username);
  assert.equal(viewer.password, undefined);
  assert(!storage.get('ip_school_session_v1').includes(passwords.get(teacher.username)));
  assert.throws(() => service.teacherAccounts(), error => error.code === 'forbidden');
  const own = service.report();
  assert.equal(own.summary.total, 32);
  assert.equal(own.summary.classes, 1);
  assert.deepEqual([...own.grades], [teacher.grade]);
  assert.deepEqual([...own.classrooms], [teacher.class_name]);
  assert(own.students.every(student => student.class_name === teacher.class_name));
  assert.equal(service.report({ grade: teacher.grade, skill: 'R' }).summary.total, 32);
  assert.equal(boot().session().class_name, teacher.class_name);
  assert.throws(() => service.report({ class_name: assignedClasses[(index + 1) % assignedClasses.length] }), error => error.code === 'forbidden');
  assert.throws(() => service.report({ grade: teacher.grade === 11 ? 10 : 11 }), error => error.code === 'forbidden');
}
service.login(teachers[0].username, passwords.get(teachers[0].username));
const savedTeacher = JSON.parse(storage.get('ip_school_session_v1'));
storage.set('ip_school_session_v1', JSON.stringify({ ...savedTeacher, role: 'school', grade: 11, class_name: '11 Lí' }));
assert.equal(service.session().role, 'teacher');
assert.equal(service.report().scope.class_name, '10 Lí', 'Scopes come from the account assignment');
service.logout();
assert.throws(() => service.report(), error => error.code === 'unauthorized');
service.login('chuyenhungyen', 'demo123');
assert.equal(service.report().summary.total, 288);

// A teacher can be assigned several classes. Class names ignore case and spacing.
const multi = service.createTeacher({ username: 'co.lan', classes: ['10 lí', ' 11 TOÁN ', '12 anh'] });
assert.deepEqual([...multi.account.classes], ['10 Lí', '11 Toán', '12 Anh']);
assert.throws(() => service.createTeacher({ username: 'co.lan', classes: ['10 Lí'] }), error => error.code === 'account_exists');
assert.throws(() => service.createTeacher({ username: 'co.sai', classes: ['Lớp Toán'] }), error => error.code === 'invalid_class_name', 'a class name has to start with its grade');
assert.throws(() => service.createTeacher({ username: 'co.sai', classes: ['2A1'] }), error => error.code === 'invalid_class_name');
assert.throws(() => service.createTeacher({ username: 'co.sai', classes: ['10 Toán', 'x'.repeat(30)] }), error => error.code === 'invalid_class_name');
assert(!service.teacherAccounts().some(teacher => teacher.username === 'co.sai'), 'a refused account is not created');
// A class can be typed instead of picked. Case, accents and spacing never make a second class, and a new class is added to the school's list.
const typed = service.createTeacher({ username: 'co.hoa', classes: ['10 Lí', ' 10  toan 1 ', '10 TOÁN 1', '10a1'] });
assert.deepEqual([...typed.account.classes], ['10 Lí', '10 toan 1', '10a1'], 'the first spelling typed is kept, the duplicate is dropped');
assert(service.schoolClasses().includes('10a1') && service.schoolClasses().includes('10 toan 1'), 'typed classes join the class list');
assert.equal(service.schoolClasses().filter(name => /toan 1/i.test(name)).length, 1);
const same = service.createTeacher({ username: 'co.mai', classes: ['10 TOÁN 1', '10 A1'] });
assert.deepEqual([...same.account.classes], ['10 toan 1', '10a1'], 'later spellings resolve to the class that already exists');
const tuned = service.updateTeacherClasses('co.mai', ['10 Anh', '11 toán 2']);
assert.deepEqual([...tuned.account.classes], ['10 Anh', '11 toán 2']);
service.logout();
service.login('co.hoa', typed.password);
assert.deepEqual([...service.session().classes], ['10 Lí', '10 toan 1', '10a1']);
assert.equal(service.report({ class_name: '10 TOAN 1' }).summary.total, 0, 'a class without students opens an empty report');
service.logout(); service.login('chuyenhungyen', 'demo123');
service.revokeTeacher('co.hoa'); service.revokeTeacher('co.mai');
assert.throws(() => service.createTeacher({ username: 'co.rong', classes: [] }), error => error.code === 'classes_required');
assert.throws(() => service.createTeacher({ username: 'A', classes: ['10 Lí'] }), error => error.code === 'invalid_username');
assert(!JSON.stringify(service.teacherAccounts()).includes(multi.password));
service.logout();
const lan = service.login('co.lan', multi.password);
assert.deepEqual([...lan.classes], ['10 Lí', '11 Toán', '12 Anh']);
assert.equal(lan.class_name, '');
const lanReport = service.report();
assert.equal(lanReport.summary.total, 96);
assert.equal(lanReport.summary.classes, 3);
assert.deepEqual([...lanReport.classrooms], ['10 Lí', '11 Toán', '12 Anh']);
assert.deepEqual([...lanReport.grades], [10, 11, 12]);
assert.equal(lanReport.scope.label, 'Tất cả lớp phụ trách');
assert.equal(service.report({ class_name: '11 toán' }).summary.total, 32);
assert.equal(service.report({ grade: 12 }).summary.total, 32);
assert.throws(() => service.report({ class_name: '10 Toán' }), error => error.code === 'forbidden');
assert.throws(() => service.report({ grade: 10, class_name: '11 Toán' }));
assert.throws(() => service.teacherAccounts(), error => error.code === 'forbidden');
assert.throws(() => service.createTeacher({ username: 'x.y.z', classes: ['10 Lí'] }), error => error.code === 'forbidden');
// Resetting a password ends the old one, revoking ends the account and its open session.
service.logout(); service.login('chuyenhungyen', 'demo123');
const renewed = service.resetTeacherPassword('co.lan');
assert.notEqual(renewed.password, multi.password);
service.logout();
assert.throws(() => service.login('co.lan', multi.password), error => error.code === 'invalid_credentials');
service.login('co.lan', renewed.password);
const open = storage.get('ip_school_session_v1');
service.logout(); service.login('chuyenhungyen', 'demo123');
service.updateTeacherClasses('co.lan', ['12 Anh']);
service.revokeTeacher('co.lan');
assert.throws(() => service.revokeTeacher('chuyenhungyen'), error => error.code === 'account_not_found');
assert(!service.teacherAccounts().some(teacher => teacher.username === 'co.lan'));
storage.set('ip_school_session_v1', open);
assert.equal(service.session(), null, 'A revoked account must lose its open session');
service.logout();
assert.throws(() => service.login('co.lan', renewed.password), error => error.code === 'invalid_credentials');
service.login('chuyenhungyen', 'demo123');

now += 8 * 3600000 + 1;
assert.equal(service.session(), null);
assert.throws(() => service.report(), error => error.code === 'unauthorized');
service.login('chuyenhungyen', 'demo123'); service.logout();
assert.equal(service.session(), null);
assert.throws(() => service.report(), error => error.code === 'unauthorized');
storage.set('ip_school_session_v1', 'invalid json'); assert.equal(service.session(), null);
storage.set('ip_school_session_v1', JSON.stringify({ account: 'chuyenhungyen', school_id: 'another-school', expires_at: now + 1000 })); assert.equal(service.session(), null);
assert.equal(storage.get('ip_session'), 'existing-assessment-session', 'School authentication must not alter assessment sessions');
console.log('School portal checks passed: school and nine teacher logins, multi-class teachers, one-time passwords, revocation, classroom boundaries, isolated sessions, 288 students, grade/class/skill aggregates, tied ranks, search, pagination and expiry.');
