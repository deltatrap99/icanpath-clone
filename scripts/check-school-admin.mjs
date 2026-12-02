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
console.log('School admin checks passed: GE staff assignment, class lists, teacher accounts from the class list, account lookup, date-range campaigns by class and teacher, join window and class checks, school list export and role boundaries.');
