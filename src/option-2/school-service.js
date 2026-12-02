/* A separate, explicitly illustrative school cohort. Assessment and GE data are never rewritten. */
(() => {
  'use strict';
  const SCHOOL = { id: 'HY-SCHOOL-DEMO', name: 'THPT Chuyên Hưng Yên', year: '2026-2027', date: '17/11/2026' };
  const SESSION_KEY = 'ip_school_session_v1';
  const SESSION_DURATION = 8 * 3600000;
  // Shared by every tab of this browser so one signed-in role cannot be mixed with another role in a second tab.
  const sessionStore = () => globalThis.localStorage || globalThis.sessionStorage;
  const GRADES = [10, 11, 12];
  const LEVELS = ['Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1'];
  const SKILLS = { overall: 'Tổng thể', L: 'Nghe', R: 'Đọc', S: 'Nói', W: 'Viết' };
  const names = ['Bồ Quốc Tuấn', 'Nguyễn Minh Anh', 'Trần Khánh Linh', 'Lê Hải Đăng', 'Phạm Ngọc Hà', 'Vũ Đức Minh', 'Đỗ Phương Anh', 'Hoàng Gia Bảo', 'Nguyễn Thảo Vy', 'Trần Nhật Nam', 'Lê Thu Trang', 'Phạm Quang Huy', 'Đặng Ngọc Mai', 'Vũ Hoàng Long', 'Nguyễn Thanh Tâm', 'Trần Bảo Ngọc', 'Đỗ Minh Khang', 'Lê Khánh Chi', 'Hoàng Tuấn Kiệt', 'Phạm Hà My', 'Nguyễn Anh Quân', 'Trần Phương Thảo', 'Vũ Minh Đức', 'Lê Ngọc Hân', 'Đặng Thành Đạt', 'Đỗ Khánh Ngân', 'Phạm Việt Anh', 'Nguyễn Mai Anh', 'Trần Duy Khánh', 'Hoàng Minh Châu', 'Lê Đức Anh', 'Vũ Thanh Trúc'];
  const classroomNames = GRADES.flatMap(grade => ['Lí', 'Toán', 'Anh'].map(subject => `${grade} ${subject}`));
  // Seeded accounts keep only salted hashes. The school account can reset any teacher password to receive a new one.
  const accountsApi = window.ICanPortalAccounts;
  if (!accountsApi) throw new Error('Load portal-accounts.js before school-service.js');
  const seeded = [
    ['chuyenhungyen', 'Tài khoản nhà trường', 'school', '', 'h1:147634f86a1f9b'],
    ['gv01', 'Giáo viên 01', 'teacher', '10 Lí', 'h1:027bdeab40d3c2'],
    ['gv02', 'Giáo viên 02', 'teacher', '10 Toán', 'h1:09182dfd7fbfb8'],
    ['gv03', 'Giáo viên 03', 'teacher', '10 Anh', 'h1:0a0cee8e198dd9'],
    ['gv04', 'Giáo viên 04', 'teacher', '11 Lí', 'h1:19696c662c7b54'],
    ['gv05', 'Giáo viên 05', 'teacher', '11 Toán', 'h1:1829122a01d524'],
    ['gv06', 'Giáo viên 06', 'teacher', '11 Anh', 'h1:0a76761df97fa3'],
    ['gv07', 'Giáo viên 07', 'teacher', '12 Lí', 'h1:11e4f2e0299cf8'],
    ['gv08', 'Giáo viên 08', 'teacher', '12 Toán', 'h1:0d23b9bba4a5c4'],
    ['gv09', 'Giáo viên 09', 'teacher', '12 Anh', 'h1:09abef4d5db3a1'],
  ].map(([username, name, role, className, pass_hash]) => ({ school_id: SCHOOL.id, username, name, role, classes: className ? [className] : [], grades: [], pass_hash }));
  // Classes typed by the demo school account are kept with the demo data, beside the nine illustrative classes.
  const typedClasses = [];
  const extraClasses = () => { const demo = window.ICanDemo; if (!demo?.db) return typedClasses; if (!Array.isArray(demo.db.fixture_classes)) demo.db.fixture_classes = []; return demo.db.fixture_classes; };
  const allClassrooms = () => [...classroomNames, ...extraClasses()];
  accountsApi.register({
    seeds: seeded,
    classes: schoolId => schoolId === SCHOOL.id ? allClassrooms() : null,
    addClasses: (schoolId, names) => {
      if (schoolId !== SCHOOL.id) return false;
      const list = extraClasses();
      for (const name of names) if (!allClassrooms().some(item => accountsApi.classKey(item) === accountsApi.classKey(name))) list.push(name);
      window.ICanDemo?.save?.();
      return true;
    },
  });
  const round = value => Math.round(value * 10) / 10;
  // These bands generate coherent fixture labels, not a scoring rule for real assessments.
  const fixtureLevel = score => LEVELS[[20, 40, 55, 70, 85].filter(cut => score >= cut).length];
  const cohort = classroomNames.flatMap((className, classIndex) => names.map((name, index) => {
    const base = index === 31 ? 17 : index === 30 ? 29 : 43 + ((index * 17 + classIndex * 11) % 44);
    const skills = Object.fromEntries(['L', 'R', 'S', 'W'].map((skill, skillIndex) => {
      const score = classIndex === 0 && index === 0 ? [98, 97, 96, 96][skillIndex] : round(Math.max(8, Math.min(92, base + ((index * 3 + skillIndex * 5 + classIndex) % 15) - 7 + (index % 4) / 10)));
      return [skill, { score, cefr: fixtureLevel(score) }];
    }));
    const score = round(Object.values(skills).reduce((sum, skill) => sum + skill.score, 0) / 4);
    return { id: `HY-${classIndex + 1}-${String(index + 1).padStart(3, '0')}`, school_id: SCHOOL.id, name: classIndex === 0 ? name : index === 0 ? ['Nguyễn Bảo An', 'Trần Minh Phúc', 'Lê Nhật Anh', 'Phạm Khánh Hòa', 'Đặng Minh Tuệ', 'Vũ Quỳnh Anh', 'Đỗ Gia Huy', 'Hoàng Thanh Bình'][classIndex - 1] : name, grade: Number(className.slice(0, 2)), class_name: className, skills, overall: { score, cefr: fixtureLevel(score) } };
  }));
  const clone = value => JSON.parse(JSON.stringify(value));
  const normalize = value => String(value || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();
  const classKey = accountsApi.classKey;
  const gradeOf = accountsApi.gradeOf;
  const FIXTURE_ID = /^HY-\d+-\d+$/;
  function fail(message, code = 'invalid_request') { throw Object.assign(new Error(message), { code }); }
  // The illustrative Hưng Yên cohort, or the completed assessments saved for a school in this browser.
  function sourceFor(schoolId) {
    if (schoolId === SCHOOL.id) return { school: { ...SCHOOL }, fixture: true, grades: [...GRADES], classrooms: allClassrooms().sort((a, b) => (accountsApi.gradeOf(a) || 0) - (accountsApi.gradeOf(b) || 0)), students: cohort };
    const real = window.ICanDemo?.portalCohort?.(schoolId);
    if (!real) fail('Chưa tìm thấy dữ liệu của trường được cấp quyền, thầy cô vui lòng liên hệ người phụ trách ICANPath.', 'forbidden');
    const classrooms = [...new Map([...(real.classes || []), ...real.students.map(student => student.class_name)].map(name => [classKey(name), name])).values()].sort((a, b) => (gradeOf(a) || 0) - (gradeOf(b) || 0) || a.localeCompare(b, 'vi', { numeric: true }));
    return { school: { ...real.school }, fixture: false, grades: [...new Set(real.students.map(student => student.grade))].sort((a, b) => a - b), classrooms, students: real.students };
  }
  // The classes a teacher may open: the assigned classes plus every class of an assigned grade, limited to classes that exist.
  function allowedClasses(account, source) {
    return source.classrooms.filter(name => (account.classes || []).some(item => classKey(item) === classKey(name)) || (account.grades || []).includes(gradeOf(name)));
  }
  function viewerFor(account) {
    const source = sourceFor(account.school_id);
    const viewer = { school: source.school, school_id: account.school_id, name: account.name, account: account.username, role: account.role };
    if (account.role === 'teacher') {
      viewer.classes = allowedClasses(account, source);
      viewer.grades = [...new Set(viewer.classes.map(gradeOf))].sort((a, b) => a - b);
      viewer.grade = viewer.grades.length === 1 ? viewer.grades[0] : null;
      viewer.class_name = viewer.classes.length === 1 ? viewer.classes[0] : '';
    }
    return viewer;
  }
  function session() {
    try {
      const saved = JSON.parse(sessionStore().getItem(SESSION_KEY) || 'null');
      const account = saved && accountsApi.get(saved.account);
      const now = Date.now();
      if (!account || account.active === false || saved.school_id !== account.school_id || !Number.isFinite(saved.expires_at) || saved.expires_at <= now || saved.expires_at > now + SESSION_DURATION) return null;
      return viewerFor(account);
    } catch { return null; }
  }
  function login(username, password) {
    const account = accountsApi.verify(username, password);
    if (!account) fail('Tên đăng nhập hoặc mật khẩu chưa đúng, thầy cô vui lòng kiểm tra và thử lại.', 'invalid_credentials');
    sessionStore().setItem(SESSION_KEY, JSON.stringify({ school_id: account.school_id, account: account.username, expires_at: Date.now() + SESSION_DURATION }));
    return session();
  }
  function logout() { sessionStore().removeItem(SESSION_KEY); }
  function requireSchool(message = 'Vui lòng dùng tài khoản nhà trường để quản lý tài khoản giáo viên.') {
    const viewer = session();
    if (viewer?.role !== 'school') fail(message, 'forbidden');
    return viewer;
  }
  function ownTeacher(viewer, username) {
    const account = accountsApi.get(username);
    if (!account || account.school_id !== viewer.school_id || account.role !== 'teacher' || account.active === false) fail('Không tìm thấy tài khoản giáo viên này trong trường.', 'account_not_found');
    return account;
  }
  function teacherAccounts() {
    const viewer = requireSchool();
    const source = sourceFor(viewer.school_id);
    return accountsApi.list(viewer.school_id).filter(account => account.role === 'teacher' && account.active).map(account => {
      const classes = allowedClasses(account, source);
      return { ...account, classes, class_name: classes.join(', '), grade: gradeOf(classes[0]) };
    });
  }
  // Campaigns of the signed-in school with their join codes, read only. A teacher sees the campaigns that include one of the assigned classes.
  const demoApi = () => window.ICanDemo;
  function visibleCampaigns(viewer) {
    const all = clone(demoApi()?.portalCampaigns?.(viewer.school_id) || []);
    if (viewer.role !== 'teacher') return all;
    const mine = new Set(viewer.classes.map(classKey));
    // The counts of a teacher cover only the students of the assigned classes.
    return all.filter(campaign => (campaign.classes.length ? campaign.classes : viewer.classes.filter(name => campaign.grades.includes(gradeOf(name)))).some(name => mine.has(classKey(name))))
      .map(campaign => {
        const own = demoApi().campaignStudents(campaign.id, viewer.classes);
        return { ...campaign, students: own.length, completed: own.filter(student => student.status === 'completed').length };
      });
  }
  function campaigns() {
    const viewer = session();
    if (!viewer) fail('Thầy cô vui lòng đăng nhập để xem các đợt kiểm tra.', 'unauthorized');
    return visibleCampaigns(viewer);
  }
  // One campaign with its students. A teacher gets only the students of the assigned classes, a school account gets all of them.
  function campaign(id) {
    const viewer = session();
    if (!viewer) fail('Thầy cô vui lòng đăng nhập để xem đợt kiểm tra.', 'unauthorized');
    const found = visibleCampaigns(viewer).find(item => item.id === id);
    if (!found) fail('Không tìm thấy đợt kiểm tra này trong phạm vi của tài khoản.', 'campaign_not_found', 404);
    const classes = viewer.role === 'teacher' ? viewer.classes : null;
    const students = clone(demoApi().campaignStudents(id, classes));
    const classNames = [...new Set(students.map(item => item.class_name).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
    return { campaign: found, students, classes: classNames };
  }
  // The public result link of one student of the scope. Links are made on demand and never rotated.
  async function resultLink(sessionId) {
    const viewer = session();
    if (!viewer) fail('Thầy cô vui lòng đăng nhập để lấy link kết quả.', 'unauthorized');
    const allowed = visibleCampaigns(viewer).some(item => demoApi().campaignStudents(item.id, viewer.role === 'teacher' ? viewer.classes : null).some(student => student.session_id === sessionId));
    if (!allowed) fail('Học sinh này không thuộc phạm vi của tài khoản.', 'forbidden', 403);
    return demoApi().resultLinkFor(sessionId, 'school:' + viewer.account);
  }
  // Public aggregate report links: the whole school for a school account, and one per class in the scope.
  function publicLinks() {
    const viewer = session();
    if (!viewer) fail('Thầy cô vui lòng đăng nhập để lấy link báo cáo.', 'unauthorized');
    const source = sourceFor(viewer.school_id);
    const names = viewer.role === 'teacher' ? viewer.classes : source.classrooms;
    return {
      school: viewer.role === 'school' ? demoApi().publicReportToken(viewer.school_id) : null,
      classes: names.map(name => ({ class_name: name, token: demoApi().publicReportToken(viewer.school_id, name) })),
    };
  }
  function schoolClasses() { const viewer = requireSchool(); return sourceFor(viewer.school_id).classrooms; }
  // Passwords are returned only here, once, when a teacher account is created or reset.
  function createTeacher({ username, classes, name } = {}) { const viewer = requireSchool(); return accountsApi.create({ school_id: viewer.school_id, role: 'teacher', username, classes, name, allowNewClasses: true }); }
  function resetTeacherPassword(username) { const viewer = requireSchool(); ownTeacher(viewer, username); return accountsApi.reset(viewer.school_id, username); }
  function revokeTeacher(username) { const viewer = requireSchool(); ownTeacher(viewer, username); return accountsApi.revoke(viewer.school_id, username); }
  function updateTeacherClasses(username, classes) { const viewer = requireSchool(); ownTeacher(viewer, username); return accountsApi.update(viewer.school_id, username, { classes, allowNewClasses: true }); }
  function report({ grade = '', class_name = '', skill = 'overall', school_id = '' } = {}) {
    const viewer = session();
    if (!viewer) fail('Thầy cô vui lòng đăng nhập để xem báo cáo.', 'unauthorized');
    if (school_id && school_id !== viewer.school_id) fail('Tài khoản này chỉ xem được dữ liệu của trường được cấp quyền.', 'forbidden');
    const source = sourceFor(viewer.school_id);
    const teacher = viewer.role === 'teacher';
    const reachable = teacher ? viewer.classes : source.classrooms;
    const reachableGrades = [...new Set(reachable.map(gradeOf))].sort((a, b) => a - b);
    const requestedGrade = grade === '' || grade == null ? '' : Number(grade);
    const requestedClass = String(class_name || '').trim();
    // Class names are matched without regard to case or spacing, so 6A1 and 6a1 are one class.
    const chosen = requestedClass ? source.classrooms.find(name => classKey(name) === classKey(requestedClass)) : '';
    if (teacher) {
      const list = viewer.classes.join(', ');
      if ((requestedClass && !viewer.classes.includes(chosen)) || (requestedGrade !== '' && !reachableGrades.includes(requestedGrade))) {
        fail(viewer.classes.length === 1 ? `Tài khoản của thầy cô được cấp quyền xem báo cáo lớp ${list}.` : `Tài khoản của thầy cô được cấp quyền xem báo cáo các lớp ${list}.`, 'forbidden');
      }
    }
    if ((requestedGrade !== '' && !source.grades.includes(requestedGrade)) || !Object.hasOwn(SKILLS, skill)) fail('Phạm vi hoặc kỹ năng chưa hợp lệ, thầy cô vui lòng chọn lại bộ lọc.');
    if (requestedClass && (!chosen || (requestedGrade !== '' && gradeOf(chosen) !== requestedGrade))) fail('Lớp học chưa thuộc khối đã chọn, thầy cô vui lòng chọn lại lớp.');
    let gradeScope = requestedGrade;
    if (chosen) gradeScope = gradeOf(chosen);
    else if (teacher && gradeScope === '' && reachableGrades.length === 1) gradeScope = reachableGrades[0];
    const scopeClasses = chosen ? [chosen] : reachable.filter(name => gradeScope === '' || gradeOf(name) === gradeScope);
    const inScope = new Set(scopeClasses.map(classKey));
    const selected = clone(source.students.filter(student => inScope.has(classKey(student.class_name))));
    selected.sort((a, b) => (skill === 'overall' ? b.overall.score - a.overall.score : b.skills[skill].score - a.skills[skill].score) || a.name.localeCompare(b.name, 'vi') || a.id.localeCompare(b.id));
    let lastScore, rank = 0;
    const students = selected.map((student, index) => {
      const value = skill === 'overall' ? student.overall : student.skills[skill];
      if (value.score !== lastScore) rank = index + 1;
      lastScore = value.score;
      return { ...student, score: value.score, cefr: value.cefr, rank };
    });
    const levels = LEVELS.map(level => ({ level, count: students.filter(student => student.cefr === level).length }));
    const histogram = [0, 20, 40, 60, 80].map(low => ({ low, high: low + 20, count: students.filter(student => student.score >= low && (low === 80 ? student.score <= 100 : student.score < low + 20)).length }));
    const popular = [...levels].sort((a, b) => b.count - a.count || LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level))[0];
    const atB1 = students.filter(student => LEVELS.indexOf(student.cefr) >= 3).length;
    const wholeAssigned = teacher && !chosen && gradeScope === '' && scopeClasses.length > 1;
    const prose = chosen ? 'lớp ' + chosen : wholeAssigned ? 'các lớp phụ trách' : scopeClasses.length === 1 && teacher ? 'lớp ' + scopeClasses[0] : gradeScope !== '' ? 'khối ' + gradeScope : teacher ? 'các lớp phụ trách' : 'toàn trường';
    const label = chosen ? 'Lớp ' + chosen : wholeAssigned ? 'Tất cả lớp phụ trách' : scopeClasses.length === 1 && teacher ? 'Lớp ' + scopeClasses[0] : gradeScope !== '' ? 'Khối ' + gradeScope : teacher ? 'Các lớp phụ trách' : 'Toàn trường';
    const diagnostics = source.fixture ? window.ICanSchoolAnalysis.report(students) : window.ICanSchoolAnalysis.aggregate(students, []);
    return { school: { ...source.school }, scope: { grade: gradeScope === '' ? null : gradeScope, class_name: chosen || (teacher && scopeClasses.length === 1 ? scopeClasses[0] : ''), classes: scopeClasses, skill, prose, label }, grades: teacher ? reachableGrades : [...source.grades], classrooms: reachable.filter(name => gradeScope === '' || gradeOf(name) === gradeScope), summary: { total: students.length, average: round(students.reduce((sum, student) => sum + student.score, 0) / (students.length || 1)), popular, at_b1: atB1, at_b1_percent: round(atB1 * 100 / (students.length || 1)), classes: new Set(students.map(student => classKey(student.class_name))).size }, levels, histogram, students, diagnostics };
  }
  function page(students, { search = '', level = '', current = 1, size = 10 } = {}) {
    const term = normalize(search);
    const filtered = students.filter(student => (!level || student.cefr === level) && (!term || normalize(student.name + ' ' + student.class_name).includes(term)));
    const pageSize = [10, 20, 50].includes(Number(size)) ? Number(size) : 10;
    const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const pageNumber = Math.min(pages, Math.max(1, Math.floor(Number(current) || 1)));
    const start = (pageNumber - 1) * pageSize;
    return { students: filtered.slice(start, start + pageSize), total: filtered.length, pages, current: pageNumber, start: filtered.length ? start + 1 : 0, end: Math.min(start + pageSize, filtered.length) };
  }
  function errorReport(scope, taskId) {
    const cohortReport = report(scope);
    const criterion = cohortReport.diagnostics.skills.flatMap(skill => skill.criteria).find(item => item.id === taskId);
    if (!criterion || criterion.skill !== cohortReport.scope.skill) fail('Lỗi chưa thuộc kỹ năng đang chọn, thầy cô vui lòng mở lại từ phần phân tích kỹ năng.', 'invalid_criterion');
    const ids = new Set(criterion.affected_ids);
    const students = cohortReport.students.filter(student => ids.has(student.id)).sort((a, b) => a.name.localeCompare(b.name, 'vi') || a.class_name.localeCompare(b.class_name, 'vi') || a.id.localeCompare(b.id));
    return { report: cohortReport, criterion, students };
  }
  function studentReport(scope, studentId, taskId = '') {
    const group = taskId ? errorReport(scope, taskId) : null;
    const cohortReport = group?.report || report(scope);
    const student = cohortReport.students.find(item => item.id === studentId);
    if (!student) fail('Học sinh chưa thuộc phạm vi báo cáo đang chọn, thầy cô vui lòng kiểm tra lại lớp hoặc khối.', 'student_not_found');
    if (group && !group.criterion.affected_ids.includes(studentId)) fail('Học sinh chưa có minh chứng khớp với lỗi đang chọn, thầy cô vui lòng quay lại danh sách.', 'student_not_affected');
    const responses = new Map((FIXTURE_ID.test(student.id) ? window.ICanSchoolEvidence.responsesFor(student) : []).map(record => [record.task_id, record]));
    const evidence = window.ICanSchoolEvidence.tasks.map(task => {
      const value = responses.get(task.id)?.value;
      const valid = (task.kind === 'choice' ? Object.keys(task.options) : ['met', 'needs_support']).includes(value);
      const status = !valid ? 'missing' : value === task.correct ? 'met' : value === task.misconception ? 'needs_support' : 'other_error';
      return { ...clone(task), value: valid ? value : null, status, response_text: !valid ? null : task.kind === 'choice' ? task.options[value] : status === 'met' ? task.better_example : task.error_example };
    });
    return { report: cohortReport, student, context_error: group?.criterion || null, evidence };
  }
  window.ICanSchoolService = { login, logout, session, campaigns, campaign, resultLink, publicLinks, teacherAccounts, schoolClasses, createTeacher, resetTeacherPassword, revokeTeacher, updateTeacherClasses, report, page, errorReport, studentReport, skills: { ...SKILLS }, levels: [...LEVELS] };
})();
