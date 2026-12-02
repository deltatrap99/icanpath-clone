import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';

// Admin school management: class lists, GE staff on a school, date-range campaigns by class and teacher, school list export and account lookup.
const memory = new Map();
const context = vm.createContext({
  window: {}, crypto: webcrypto, URL, URLSearchParams, console, Date, Math, Set, Map, Blob, Uint32Array,
  localStorage: { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, String(value)), removeItem: key => memory.delete(key) },
  document: { addEventListener() {} },
});
context.window.localStorage = context.localStorage;
for (const file of ['demo-core.js', 'audio-manifest.js', 'demo-assessment.js', 'portal-accounts.js', 'demo-staff.js', 'option-2/school-evidence.js', 'option-2/school-analysis.js', 'option-2/school-service.js']) vm.runInContext(readFileSync(new URL('../src/' + file, import.meta.url), 'utf8'), context, { filename: file });
const D = context.window.ICanDemo;
const call = async (path, method = 'GET', body) => (await D.request(path, { method, body })).data;
const fails = async (path, method, body, code) => { try { await D.request(path, { method, body }); } catch (error) { assert.equal(error.code, code, `${path} should fail with ${code} but failed with ${error.code}`); return error; } assert.fail('Expected ' + code); };
// Objects built inside the vm have their own prototypes, so structures are compared as JSON.
const same = (actual, expected, message) => assert.equal(JSON.stringify(actual), JSON.stringify(expected), message);
const iso = offset => { const d = new Date(); d.setDate(d.getDate() + offset); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

await call('/api/staff/login', 'POST', { username: 'admin', password: 'demo123' });

// 1. A school can be tied to one GE staff account at creation, and the admin can change it later.
const staff = (await call('/api/staff/staff-accounts')).staff;
assert(staff.some(user => user.username === 'staff'), 'staff accounts are listed');
const provinces = (await call('/api/catalog/provinces')).provinces;
await fails('/api/staff/schools', 'POST', { province_code: provinces[0].code, ward_name: 'Phường Ba Đình', name: 'THCS Gắn nhân viên', ge_staff: 'khong-co' }, 'unknown_staff');
const created = (await call('/api/staff/schools', 'POST', { province_code: provinces[0].code, ward_name: 'Phường Ba Đình', name: 'THCS Gắn nhân viên', ownership: 'public', ge_staff: 'staff' })).school;
assert.equal(created.ge_staff_username, 'staff');
const schoolId = created.id;
let patched = (await call('/api/admin/schools/' + schoolId, 'PATCH', { ge_staff: '' })).school;
assert.equal(patched.ge_staff_username, null);
patched = (await call('/api/admin/schools/' + schoolId, 'PATCH', { ge_staff: 'GE Demo' })).school;
assert.equal(patched.ge_staff_username, 'GE Demo');

// Editing the school: name, place, kind of school and programme, with the same checks as creating one.
await fails('/api/admin/schools/' + schoolId, 'PATCH', { name: 'A' }, 'invalid_school_name');
await fails('/api/admin/schools/' + schoolId, 'PATCH', { province_code: 'khong-co' }, 'invalid_province');
await fails('/api/admin/schools/' + schoolId, 'PATCH', { ward_name: 'X' }, 'invalid_ward');
await fails('/api/admin/schools/' + schoolId, 'PATCH', { ownership: 'khac' }, 'invalid_school');
await fails('/api/admin/schools/' + schoolId, 'PATCH', { program: 'khong-co' }, 'invalid_school');
const edited = (await call('/api/admin/schools/' + schoolId, 'PATCH', { name: 'THCS Đã sửa', ward_name: 'Phường Cửa Nam', province_code: provinces[1].code, ownership: 'private', specialized: true, program: 'bilingual' })).school;
assert.equal(edited.name, 'THCS Đã sửa');
assert.equal(edited.ward, 'Phường Cửa Nam');
assert.equal(edited.province, provinces[1].name);
assert.equal(edited.ownership, 'private');
assert.equal(edited.specialized, true);
assert.equal(edited.program, 'bilingual');
assert.equal(edited.ge_staff_username, 'GE Demo', 'editing the school keeps the GE staff member in charge');
const cleared = (await call('/api/admin/schools/' + schoolId, 'PATCH', { program: '', specialized: false })).school;
assert.equal(cleared.program, null);
assert.equal(cleared.specialized, false);
assert.equal(D.db.audit.find(item => item.action === 'school_update' && item.target === schoolId).detail.ward, 'Phường Cửa Nam', 'the change is recorded in the audit log');
const twin = (await call('/api/staff/schools', 'POST', { province_code: provinces[1].code, ward_name: 'Phường Cửa Nam', name: 'THCS Trùng tên', ownership: 'public' })).school;
await fails('/api/admin/schools/' + twin.id, 'PATCH', { name: 'THCS Đã sửa' }, 'school_exists');
await call('/api/admin/schools/' + twin.id, 'DELETE', { confirm: twin.id });
await call('/api/admin/schools/' + schoolId, 'PATCH', { name: 'THCS Gắn nhân viên', province_code: provinces[0].code, ward_name: 'Phường Ba Đình', ownership: 'public' });

// 3. Class list: grade, class name and the teacher in charge.
await fails('/api/admin/school-classes', 'POST', { school_id: schoolId, action: 'add', grade: 6, name: '7A1' }, 'invalid_class_name');
await fails('/api/admin/school-classes', 'POST', { school_id: schoolId, action: 'add', grade: 2, name: '2A1' }, 'invalid_grade');
const a1 = (await call('/api/admin/school-classes', 'POST', { school_id: schoolId, action: 'add', grade: 6, name: '6A1', teacher_name: 'Cô Lan' })).class;
await call('/api/admin/school-classes', 'POST', { school_id: schoolId, action: 'add', grade: 6, name: '6A2', teacher_name: 'Thầy Minh' });
await call('/api/admin/school-classes', 'POST', { school_id: schoolId, action: 'add', grade: 7, name: '7B1' });
await fails('/api/admin/school-classes', 'POST', { school_id: schoolId, action: 'add', grade: 6, name: '6a1' }, 'class_exists');
await call('/api/admin/school-classes', 'POST', { school_id: schoolId, action: 'update', class_id: a1.id, grade: 6, name: '6A1', teacher_name: 'Cô Lan Anh' });
let setup = await call('/api/staff/school-setup?school_id=' + schoolId);
same(setup.classes.map(item => item.name), ['6A1', '6A2', '7B1']);
assert.equal(setup.classes[0].teacher_name, 'Cô Lan Anh');

// A school with its own class list offers exactly those classes, nothing inferred from assessments.
assert.equal(JSON.stringify([...context.window.ICanPortalAccounts.classes(schoolId)]), JSON.stringify(['6A1', '6A2', '7B1']));

// 2. Teacher accounts pick their classes from that list, and every account can be looked up afterwards.
await fails('/api/admin/portal-accounts', 'POST', { school_id: schoolId, action: 'create', username: 'co.lan', role: 'teacher', classes: ['9A1'] }, 'unknown_class');
const lan = await call('/api/admin/portal-accounts', 'POST', { school_id: schoolId, action: 'create', username: 'co.lan', role: 'teacher', classes: ['6a1', '6A2'] });
same([...lan.account.classes], ['6A1', '6A2']);
const khoi7 = await call('/api/admin/portal-accounts', 'POST', { school_id: schoolId, action: 'create', username: 'thay.minh', role: 'teacher', grade: 7 });
same([...khoi7.account.classes], ['7B1']);
setup = await call('/api/staff/school-setup?school_id=' + schoolId);
same([...setup.classes[0].accounts], ['co.lan']);
same([...setup.classes[2].accounts], ['thay.minh']);
await call('/api/admin/portal-accounts', 'POST', { school_id: schoolId, action: 'revoke', username: 'thay.minh' });
const everyone = (await call('/api/admin/portal-accounts?all=1')).accounts;
assert(everyone.some(item => item.username === 'co.lan' && item.school_name === 'THCS Gắn nhân viên' && item.active), 'active account is listed with its school');
assert(everyone.some(item => item.username === 'thay.minh' && !item.active), 'revoked accounts stay in the lookup');
assert(everyone.some(item => item.username === 'gv01'), 'seeded accounts are listed too');
assert(everyone.every(item => !('pass_hash' in item) && !('password' in item)), 'no secret leaves the lookup');

// Editing a teacher account: the display name and the classes in charge are changed separately or together.
await fails('/api/admin/portal-accounts', 'POST', { school_id: schoolId, action: 'update', username: 'co.lan', name: 'A' }, 'invalid_name');
const renamed = await call('/api/admin/portal-accounts', 'POST', { school_id: schoolId, action: 'update', username: 'co.lan', name: 'Cô Nguyễn Thị Lan' });
assert.equal(renamed.account.name, 'Cô Nguyễn Thị Lan');
same(renamed.account.classes, ['6A1', '6A2']);
const regrouped = await call('/api/admin/portal-accounts', 'POST', { school_id: schoolId, action: 'update', username: 'co.lan', classes: ['6A2', '7B1'], name: 'Cô Lan' });
same(regrouped.account.classes, ['6A2', '7B1']);
assert.equal(regrouped.account.name, 'Cô Lan');
await fails('/api/admin/portal-accounts', 'POST', { school_id: schoolId, action: 'update', username: 'co.lan', classes: [] }, 'classes_required');
await call('/api/admin/portal-accounts', 'POST', { school_id: schoolId, action: 'update', username: 'co.lan', classes: ['6A1', '6A2'] });

// 5. Campaign with a date range, specific classes and a teacher account.
const today = iso(0);
await fails('/api/staff/campaigns', 'POST', { school_id: schoolId, start_date: iso(2), end_date: iso(1), classes: ['6A1'] }, 'invalid_date_range');
await fails('/api/staff/campaigns', 'POST', { school_id: schoolId, start_date: today, end_date: today, teacher_account: 'thay.minh', classes: ['7B1'] }, 'unknown_teacher');
await fails('/api/staff/campaigns', 'POST', { school_id: schoolId, start_date: today, end_date: today, teacher_account: 'co.lan', classes: ['7B1'] }, 'class_not_assigned');
const byTeacher = (await call('/api/staff/campaigns', 'POST', { school_id: schoolId, start_date: today, end_date: iso(3), teacher_account: 'co.lan' })).campaign;
same([...byTeacher.classes], ['6A1', '6A2'], 'classes follow the teacher account');
same([...byTeacher.grades], [6]);
assert.equal(byTeacher.teacher_account, 'co.lan');
assert.equal(byTeacher.ge_staff, 'Nhân viên GE', 'the campaign carries the staff member assigned to the school');
assert.equal(byTeacher.end_date, iso(3));
const single = (await call('/api/staff/campaigns', 'POST', { school_id: schoolId, test_date: today, grades: [6, 7] })).campaign;
assert.equal(single.end_date, today, 'a single date is a one-day range');
const oneClass = (await call('/api/staff/campaigns', 'POST', { school_id: schoolId, start_date: today, end_date: today, classes: ['6A2'] })).campaign;
same([...oneClass.classes], ['6A2']);

// A campaign built from grades still picks the class from the school's list for the chosen grade.
const gradeInfo = await call('/api/join/' + single.join_code);
same(gradeInfo.school_classes.filter(item => item.grade === 6).map(item => item.name), ['6A1', '6A2']);
const spare = { email: 'phuhuynh@example.com', phone: '0912345678' };
await fails('/api/sessions', 'POST', { join_code: single.join_code, full_name: 'Lớp ngoài danh sách', grade: 6, class_name: '6A9', contact: spare }, 'invalid_class');
const listedJoin = await call('/api/sessions', 'POST', { join_code: single.join_code, full_name: 'Lớp trong danh sách', grade: 7, class_name: '7b1', contact: spare });
assert.equal(D.db.sessions[listedJoin.session_token].student.class_name, '7B1');
// Students can only join inside the window, and only with a class of the campaign.
const contact = { email: 'phuhuynh@example.com', phone: '0912345678' };
const info = await call('/api/join/' + byTeacher.join_code);
same([...info.classes], ['6A1', '6A2']);
await fails('/api/sessions', 'POST', { join_code: byTeacher.join_code, full_name: 'Học sinh lớp khác', grade: 6, class_name: '6A9', contact }, 'invalid_class');
await fails('/api/sessions', 'POST', { join_code: byTeacher.join_code, full_name: 'Học sinh sai khối', grade: 7, class_name: '6A1', contact }, 'invalid_grade');
const joined = await call('/api/sessions', 'POST', { join_code: byTeacher.join_code, full_name: 'Học sinh đúng lớp', grade: 6, class_name: '6a1', contact });
assert(joined.session_token);
assert.equal(D.db.sessions[joined.session_token].student.class_name, '6A1', 'the class keeps the school spelling');
// Consultation requests of a campaign are listed for staff, without the private result token.
D.db.consult_leads = [{ id: 'lead-1', result_token: 'r1', created_at: Date.now(), product: 'EasyPass', phone: '0912345678', student_id: D.db.sessions[joined.session_token].student.student_id, student_name: 'Học sinh đúng lớp', class_name: '6A1', campaign_id: byTeacher.id }];
const detail = await call('/api/staff/campaigns/' + byTeacher.id);
assert.equal(detail.consult_leads.length, 1);
assert.equal(detail.consult_leads[0].phone, '0912345678');
assert(!('result_token' in detail.consult_leads[0]));
D.db.consult_leads = [];
const future = (await call('/api/staff/campaigns', 'POST', { school_id: schoolId, start_date: iso(5), end_date: iso(6), classes: ['6A1'] })).campaign;
await fails('/api/join/' + future.join_code, 'GET', undefined, 'campaign_not_started');
const past = (await call('/api/staff/campaigns', 'POST', { school_id: schoolId, start_date: iso(-6), end_date: iso(-5), classes: ['6A1'] })).campaign;
await fails('/api/join/' + past.join_code, 'GET', undefined, 'campaign_ended');
assert((await call('/api/join/E8YYZD')).grades.length > 0, 'campaigns created before date ranges keep working');

// Bulk import: classes and teacher accounts from one file, checked first and created all or nothing.
const school2 = (await call('/api/staff/schools', 'POST', { province_code: provinces[0].code, ward_name: 'Phường Ba Đình', name: 'THCS Nhập hàng loạt', ownership: 'public' })).school;
const file = [
  { line: 2, grade: '6', name: '6A1', teacher_name: 'Cô Lan', username: 'lan.import' },
  { line: 3, grade: '6', name: '6A2', teacher_name: 'Cô Lan', username: 'lan.import' },
  { line: 4, grade: 'Khối 7', name: '7 B1', teacher_name: 'Thầy Minh', username: 'minh.import' },
  { line: 5, grade: '7', name: '7B2', teacher_name: '', username: '' },
];
const asImport = (rows, dry = true, id = school2.id) => call('/api/admin/school-import', 'POST', { school_id: id, rows, dry_run: dry });
await fails('/api/admin/school-import', 'POST', { school_id: school2.id, rows: [] }, 'empty_import');
const preview = await asImport(file);
assert.equal(preview.dry_run, true);
same(preview.summary, { classes_new: 4, classes_updated: 0, accounts_new: 2, accounts_updated: 0 });
assert.equal(preview.errors.length, 0);
assert.equal((D.db.schools.find(item => item.id === school2.id).classes || []).length, 0, 'a preview creates nothing');
assert.equal(D.db.portal_accounts.some(item => item.username === 'lan.import'), false);
const broken = await asImport([
  { line: 2, grade: '12', name: '12A1' }, { line: 3, grade: '6', name: '7A1' }, { line: 4, grade: '6', name: '6A1' }, { line: 5, grade: '6', name: '6a1' },
  { line: 6, grade: '6', name: '6A3', username: 'Co Lan' }, { line: 7, grade: '6', name: '6A4', username: 'co.lan' }, { line: 8, grade: '', name: '' },
]);
same(broken.errors.map(item => item.line), [2, 3, 5, 6, 7, 8]);
assert.match(broken.errors[0].message, /từ lớp 3 đến lớp 11/);
assert.match(broken.errors[2].message, /dòng 4/);
assert.match(broken.errors[4].message, /đã được dùng cho tài khoản khác/);
await fails('/api/admin/school-import', 'POST', { school_id: school2.id, rows: [{ line: 2, grade: '12', name: '12A1' }], dry_run: false }, 'import_invalid');
assert.equal((D.db.schools.find(item => item.id === school2.id).classes || []).length, 0, 'a file with errors creates nothing');
const made = await asImport(file, false);
same(made.summary, { classes_new: 4, classes_updated: 0, accounts_new: 2, accounts_updated: 0 });
const lanMade = made.accounts.find(item => item.username === 'lan.import');
assert.match(lanMade.password, /^[A-Za-z0-9]{4}-[A-Za-z0-9]{4}-[A-Za-z0-9]{4}$/);
same(lanMade.classes, ['6A1', '6A2']);
same(made.accounts.find(item => item.username === 'minh.import').classes, ['7B1']);
same(D.db.schools.find(item => item.id === school2.id).classes.map(item => [item.name, item.teacher_name]), [['6A1', 'Cô Lan'], ['6A2', 'Cô Lan'], ['7B1', 'Thầy Minh'], ['7B2', '']]);
assert.equal(D.db.portal_accounts.find(item => item.username === 'lan.import').pass_hash.startsWith('h1:'), true, 'imported passwords are stored hashed');
assert.equal(context.window.ICanSchoolService.login('lan.import', lanMade.password).account, 'lan.import');
context.window.ICanSchoolService.logout();
// A second run reuses the classes and accounts, adds the new class to the teacher and issues no new password.
const again2 = await asImport([...file, { line: 6, grade: '7', name: '7B3', teacher_name: 'Cô Lan', username: 'lan.import' }], false);
same(again2.summary, { classes_new: 1, classes_updated: 4, accounts_new: 0, accounts_updated: 2 });
assert(again2.accounts.every(item => item.password === undefined));
same(again2.accounts.find(item => item.username === 'lan.import').classes, ['6A1', '6A2', '7B3']);

// The school account sees the campaigns and join codes of its own school only, a teacher account sees the campaigns of the assigned classes.
const own = (await call('/api/staff/campaigns', 'POST', { school_id: school2.id, start_date: today, end_date: iso(2), classes: ['6A1'], teacher_account: 'lan.import' })).campaign;
const schoolLogin = await call('/api/admin/portal-accounts', 'POST', { school_id: school2.id, action: 'create', username: 'truong.import', role: 'school' });
const portal = context.window.ICanSchoolService;
portal.login('truong.import', schoolLogin.password);
const listed = portal.campaigns();
same(listed.map(item => item.join_code), [own.join_code]);
assert.equal(listed[0].window, 'open');
same(listed[0].classes, ['6A1']);
assert.equal(listed[0].teacher, 'Cô Lan');
assert(!listed.some(item => item.join_code === byTeacher.join_code), 'campaigns of another school stay hidden');
// The school account can type classes for a teacher: spelling variants are one class, a new class joins the school's class list.
const typedTeacher = portal.createTeacher({ username: 'co.nhap', classes: ['6a1', ' 6  B7 ', '6 b7'] });
same(typedTeacher.account.classes, ['6 B7', '6A1']);
same(D.db.schools.find(item => item.id === school2.id).classes.map(item => [item.name, item.grade]).filter(([name]) => name === '6 B7'), [['6 B7', 6]]);
assert.equal(D.db.schools.find(item => item.id === school2.id).classes.filter(item => /b7/i.test(item.name)).length, 1);
assert.throws(() => portal.createTeacher({ username: 'co.sai2', classes: ['Lớp 6'] }), error => error.code === 'invalid_class_name');
assert.equal(D.db.portal_accounts.some(item => item.username === 'co.sai2'), false);
portal.revokeTeacher('co.nhap');
portal.logout();

// A teacher sees only the campaigns that include an assigned class, and only the students of those classes.
const wide = (await call('/api/staff/campaigns', 'POST', { school_id: school2.id, start_date: today, end_date: iso(2), classes: ['6A1', '6A2', '7B1'] })).campaign;
const joinAs = (code, name, grade, className, phone) => call('/api/sessions', 'POST', { join_code: code, full_name: name, grade, class_name: className, contact: { email: 'ph@example.com', phone } });
const an = await joinAs(wide.join_code, 'Nguyễn Văn An', 6, '6A1', '0912 345 678');
const binh = await joinAs(wide.join_code, 'Trần Thị Bình', 6, '6A2', '0987654321');
const chi = await joinAs(wide.join_code, 'Lê Chi', 7, '7B1', '0369 111 222');
const done = D.db.sessions[binh.session_token];
done.status = 'completed'; done.section = 'done'; done.result_token = 'result-binh-test';
D.db.results['result-binh-test'] = { student: done.student, overall: { theta: 3, cefr: 'B1' }, skills: Object.fromEntries(['L', 'R', 'S', 'W'].map(k => [k, { theta: 3 }])), confidence: { level: 'high', score: 90 }, improvements: [{ label_vi: 'Kỹ năng Viết' }], products: [{ id: 'practice', name: 'ICAN Practice / AI Tutor' }] };
const filterApi = context.window.ICanStudentFilter || (vm.runInContext(readFileSync(new URL('../src/student-filter.js', import.meta.url), 'utf8'), context, { filename: 'student-filter.js' }), context.window.ICanStudentFilter);
portal.login('lan.import', lanMade.password);
const mineIds = portal.campaigns().map(item => item.id);
assert(mineIds.includes(own.id) && mineIds.includes(wide.id), 'the teacher sees campaigns that include an assigned class');
const teacherView = portal.campaign(wide.id);
same(teacherView.students.map(item => item.full_name).sort(), ['Nguyễn Văn An', 'Trần Thị Bình'].sort(), 'a teacher does not see students of classes they do not teach, 7B1 belongs to Thầy Minh and is not assigned to Cô Lan');
same(teacherView.classes, ['6A1', '6A2']);
assert.throws(() => portal.campaign('khong-co'), error => error.code === 'campaign_not_found');
// Result links: only for students of the scope who finished, and the same link every time.
await assert.rejects(() => portal.resultLink(D.db.sessions[an.session_token].session_id || an.session_token), error => error.code === 'session_not_completed');
const linkToken = await portal.resultLink(binh.session_token);
assert.equal(linkToken, 'result-binh-test');
assert.equal(await portal.resultLink(binh.session_token), linkToken, 'asking twice returns the same link');
await assert.rejects(() => portal.resultLink(chi.session_token), error => error.code === 'forbidden');
// Public report links: one for each assigned class, none for the whole school.
const teacherLinks = portal.publicLinks();
assert.equal(teacherLinks.school, null);
same(teacherLinks.classes.map(item => item.class_name), ['6A1', '6A2', '7B3'], 'one link for each assigned class');
assert.equal(portal.publicLinks().classes[0].token, teacherLinks.classes[0].token, 'public class links are not rotated');
portal.logout();
portal.login('truong.import', schoolLogin.password);
const schoolView = portal.campaign(wide.id);
assert.equal(schoolView.students.length, 3, 'the school account sees every class of the campaign');
same(schoolView.classes, ['6A1', '6A2', '7B1']);
const schoolLinks = portal.publicLinks();
assert(schoolLinks.school && schoolLinks.school !== teacherLinks.classes[0].token, 'a school account gets the school link');
await assert.rejects(() => portal.resultLink('khong-co'), error => error.code === 'forbidden');
portal.logout();
// A public class report only carries the students of that class.
const classReport = (await D.request('/api/school-report', { headers: { 'x-report-token': teacherLinks.classes.find(item => item.class_name === '6A2').token } })).data;
assert.equal(classReport.scope_class, '6A2');
assert(JSON.stringify(classReport).includes('6A2') && !JSON.stringify(classReport).includes('Nguyễn Văn An'), 'the class report leaves out other classes and student names');
await assert.rejects(() => D.request('/api/school-report', { headers: { 'x-report-token': 'khong-co' } }), error => error.code === 'report_not_found');

// The student filter: name without accents, class, phone in any spelling and status, combined.
const students = schoolView.students;
const ids = query => filterApi.filter(students, query).map(item => item.full_name).sort();
same(ids({ q: 'nguyen van' }), ['Nguyễn Văn An']);
same(ids({ q: 'binh' }), ['Trần Thị Bình']);
same(ids({ q: '6a2' }), ['Trần Thị Bình']);
same(ids({ q: '0912345678' }), ['Nguyễn Văn An']);
same(ids({ q: '+84 912.345.678' }), ['Nguyễn Văn An']);
same(ids({ q: '0987' }), ['Trần Thị Bình']);
same(ids({ status: 'completed' }), ['Trần Thị Bình']);
same(ids({ status: 'active' }), ['Lê Chi', 'Nguyễn Văn An']);
same(ids({ class_name: '7b1' }), ['Lê Chi']);
same(ids({ q: 'binh', status: 'active' }), [], 'filters combine');
same(ids({ q: 'zzz' }), []);
assert.equal(ids({}).length, 3);
assert.equal(filterApi.active({}), false);
assert.equal(filterApi.active({ q: ' ', status: '' }), false);
assert.equal(filterApi.active({ status: 'active' }), true);
await call('/api/admin/campaigns/' + wide.id, 'DELETE', { confirm: wide.id });
await call('/api/admin/campaigns/' + own.id, 'DELETE', { confirm: own.id });

// A class used by a campaign cannot be removed until the campaign is gone.
await fails('/api/admin/school-classes', 'POST', { school_id: schoolId, action: 'remove', class_id: a1.id }, 'class_in_use');

// 4. School list export: one row per campaign with counts and the report link, no personal data.
const csv = D.schoolsCsv();
const lines = csv.replace(/^﻿/, '').trim().split('\r\n');
assert.match(lines[0], /School ID.*Tên trường.*Tỉnh\/Thành phố/);
assert(lines[0].includes('Link báo cáo trường') && lines[0].includes('Học sinh tham gia') && lines[0].includes('Đang làm bài'));
const mine = lines.filter(line => line.includes(schoolId));
assert.equal(mine.length, 5, 'one row for each of the five campaigns of the school');
assert(mine.every(line => line.includes('#/school/school-report')), 'every row carries the school report link');
assert(mine.some(line => line.includes(byTeacher.join_code) && line.includes('6A1, 6A2') && line.includes('"1","0","1"')), 'participants, completed and in-progress counts are exported');
assert(!csv.includes('Học sinh đúng lớp') && !csv.includes('0912345678') && !csv.includes('phuhuynh@'), 'the export carries no student names or contact details');
assert(csv.includes('Nhân viên GE'), 'the assigned GE staff member is exported');
const again = D.schoolsCsv();
assert.equal(again.split('#/school/')[1].split('"')[0], csv.split('#/school/')[1].split('"')[0], 'exporting twice keeps the same report link');

// Staff cannot manage classes or the GE assignment, only admins can.
await call('/api/staff/logout', 'POST', {});
await call('/api/staff/login', 'POST', { username: 'staff', password: 'demo123' });
await fails('/api/admin/school-classes', 'POST', { school_id: schoolId, action: 'add', grade: 8, name: '8A1' }, 'forbidden');
await fails('/api/admin/schools/' + schoolId, 'PATCH', { ge_staff: '' }, 'forbidden');
assert((await call('/api/staff/school-setup?school_id=' + schoolId)).classes.length === 3, 'staff can still read the class list');
console.log('School admin checks passed: GE staff assignment, editing a school, editing a teacher account, class lists, bulk import of classes and teacher accounts, school-side campaign list, teacher accounts from the class list, account lookup, date-range campaigns by class and teacher, join window and class checks, school list export and role boundaries.');
