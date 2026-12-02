/* Local-only staff and administration service for the ICAN Path clone. */
(function registerStaffDemo() {
  'use strict';
  const D = window.ICanDemo;
  if (!D) throw new Error('Load demo-core.js before demo-staff.js');
  const CEFR = ['Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1'];
  const KEYS = ['overall', 'L', 'R', 'S', 'W'];
  const SKILLS = { L: 'Nghe', R: 'Đọc', S: 'Nói', W: 'Viết' };
  const PROGRAMS = ['standard', 'enhanced', 'bilingual', 'international'];
  const FALLBACK_PROVINCES = [
  {
    "code": "P34",
    "name": "An Giang"
  },
  {
    "code": "P16",
    "name": "Bắc Ninh"
  },
  {
    "code": "P11",
    "name": "Cao Bằng"
  },
  {
    "code": "P33",
    "name": "Cà Mau"
  },
  {
    "code": "P30",
    "name": "Cần Thơ"
  },
  {
    "code": "P23",
    "name": "Gia Lai"
  },
  {
    "code": "P02",
    "name": "Huế"
  },
  {
    "code": "P01",
    "name": "Hà Nội"
  },
  {
    "code": "P10",
    "name": "Hà Tĩnh"
  },
  {
    "code": "P17",
    "name": "Hưng Yên"
  },
  {
    "code": "P18",
    "name": "Hải Phòng"
  },
  {
    "code": "P24",
    "name": "Khánh Hòa"
  },
  {
    "code": "P03",
    "name": "Lai Châu"
  },
  {
    "code": "P13",
    "name": "Lào Cai"
  },
  {
    "code": "P25",
    "name": "Lâm Đồng"
  },
  {
    "code": "P06",
    "name": "Lạng Sơn"
  },
  {
    "code": "P09",
    "name": "Nghệ An"
  },
  {
    "code": "P19",
    "name": "Ninh Bình"
  },
  {
    "code": "P15",
    "name": "Phú Thọ"
  },
  {
    "code": "P22",
    "name": "Quảng Ngãi"
  },
  {
    "code": "P07",
    "name": "Quảng Ninh"
  },
  {
    "code": "P20",
    "name": "Quảng Trị"
  },
  {
    "code": "P05",
    "name": "Sơn La"
  },
  {
    "code": "P27",
    "name": "TP. Hồ Chí Minh"
  },
  {
    "code": "P08",
    "name": "Thanh Hóa"
  },
  {
    "code": "P14",
    "name": "Thái Nguyên"
  },
  {
    "code": "P12",
    "name": "Tuyên Quang"
  },
  {
    "code": "P29",
    "name": "Tây Ninh"
  },
  {
    "code": "P31",
    "name": "Vĩnh Long"
  },
  {
    "code": "P04",
    "name": "Điện Biên"
  },
  {
    "code": "P21",
    "name": "Đà Nẵng"
  },
  {
    "code": "P26",
    "name": "Đắk Lắk"
  },
  {
    "code": "P28",
    "name": "Đồng Nai"
  },
  {
    "code": "P32",
    "name": "Đồng Tháp"
  }
];
  const FALLBACK_WARDS = {
    '01': ['Ba Đình', 'Hoàn Kiếm', 'Cầu Giấy', 'Đống Đa', 'Tây Hồ'],
    '79': ['Sài Gòn', 'Bến Thành', 'Tân Định', 'Thủ Đức', 'Bình Thạnh'],
    '48': ['Hải Châu', 'Thanh Khê', 'Sơn Trà', 'Ngũ Hành Sơn', 'Hòa Cường'],
    'P01': ['Ba Đình', 'Hoàn Kiếm', 'Cầu Giấy', 'Đống Đa', 'Tây Hồ'],
    'P27': ['Sài Gòn', 'Bến Thành', 'Tân Định', 'Thủ Đức', 'Bình Thạnh'],
    'P21': ['Hải Châu', 'Thanh Khê', 'Sơn Trà', 'Ngũ Hành Sơn', 'Hòa Cường'],
  };
  const text = (value) => String(value == null ? '' : value).trim();
  const norm = (value) => text(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  const db = () => D.db;
  const stamp = () => Date.now();
  const num = (value) => value == null || value === '' || !Number.isFinite(Number(value)) ? null : Number(value);
  const fail = (status, message, code) => D.fail(status, message, code || 'invalid_request');
  function bodyOf(options) {
    if (typeof options.body !== 'string') return options.body || {};
    try { return JSON.parse(options.body); } catch (_) { return fail(400, 'Dữ liệu gửi lên không hợp lệ.', 'invalid_json'); }
  }
  function initCollections() {
    for (const key of ['schools', 'campaigns', 'users', 'audit']) if (!Array.isArray(db()[key])) db()[key] = [];
    for (const key of ['sessions', 'results']) if (!db()[key] || typeof db()[key] !== 'object') db()[key] = {};
  }
  function audit(action, target, detail) {
    db().audit.unshift({ at: stamp(), actor: db().me?.username || db().me?.name || 'demo', action, target: String(target), detail: detail || null });
    db().audit = db().audit.slice(0, 1000);
  }
  function meView(user) {
    return { id: user.id, username: user.username, name: user.name || user.display_name || user.username, role: user.role };
  }
  function auth(admin) {
    const me = db().me;
    if (!me) return fail(401, 'Bạn cần đăng nhập bằng tài khoản để tiếp tục sử dụng chức năng này.', 'unauthorized');
    const user = db().users.find((u) => u.id === me.id);
    if (user && (!user.active || user.role !== me.role)) {
      db().me = null; D.save();
      return fail(401, 'Phiên đăng nhập của bạn đã kết thúc, bạn hãy đăng nhập lại để tiếp tục.', 'unauthorized');
    }
    if (admin && me.role !== 'admin') return fail(403, 'Chức năng này chỉ dành cho quản trị viên.', 'forbidden');
    return me;
  }
  const publicUser = ({ password, ...user }) => user;
  function provinces() {
    return D.catalog?.provinces || db().catalog?.provinces || FALLBACK_PROVINCES;
  }
  function getSchool(id) {
    const school = db().schools.find((s) => String(s.id) === String(id));
    if (!school) return fail(404, 'Không tìm thấy trường trong hệ thống.', 'school_not_found');
    return school;
  }
  function getCampaign(id) {
    const campaign = db().campaigns.find((c) => String(c.id) === String(id));
    if (!campaign) return fail(404, 'Không tìm thấy đợt kiểm tra.', 'campaign_not_found');
    return campaign;
  }
  function sessionFor(id) {
    return db().sessions[id] || Object.values(db().sessions).find((s) => String(s.id || s.session_id || s.token) === String(id));
  }
  function resultFor(session, row) {
    const token = row?.result_token || session?.result_token;
    const value = token && db().results[token];
    if (value) return value.result || value;
    const studentId = row?.student_id || session?.student?.student_id;
    const valueById = studentId && Object.values(db().results).find((r) => (r.result || r).student?.student_id === studentId);
    return valueById ? valueById.result || valueById : null;
  }
  function rows() {
    return D.listStudents().map((row) => {
      const session = sessionFor(row.session_id || row.token) || Object.values(db().sessions).find((s) => s.student?.student_id === row.student_id);
      const student = session?.student || {};
      const campaignId = row.campaign_id || student.campaign_id || session?.campaign_id;
      const campaign = db().campaigns.find((c) => c.id === campaignId);
      const schoolId = row.school_id || student.school_id || session?.school_id || campaign?.school_id;
      const school = db().schools.find((s) => s.id === schoolId);
      const result = resultFor(session, row);
      const profile = session?.profile || row.profile || {};
      const skillScores = Object.fromEntries(['L', 'R', 'S', 'W'].map((k) => [k, num(result?.skills?.[k]?.theta ?? row.avg?.[k] ?? row[k]) ]));
      return {
        ...student, ...row,
        student_id: row.student_id || student.student_id,
        session_id: row.session_id || session?.id || session?.session_id || session?.token,
        school_id: schoolId, campaign_id: campaignId,
        school_name: school?.name || row.school_name || student.school_name || 'Chưa có trường',
        province: school?.province || school?.province_name || row.province || 'Chưa xác định',
        grade: Number(row.grade || student.grade) || null,
        test_date: row.test_date || student.test_date || campaign?.test_date || '',
        status: row.status || session?.status || 'active',
        section: row.section || session?.section,
        cefr_overall: row.cefr_overall || result?.overall?.cefr || null,
        confidence_level: row.confidence_level || result?.confidence?.level || null,
        confidence_score: row.confidence_score ?? result?.confidence?.score ?? null,
        quality: Object.keys(row.quality || {}).length ? row.quality : result?.quality || result?.confidence?.quality || null,
        engagement_score: row.engagement_score ?? result?.quality?.engagement?.score ?? null,
        contact_phone: session?.contact?.phone || null,
        _result: result, _profile: profile,
        _scores: { overall: num(result?.overall?.theta ?? row.theta_overall ?? row.avg?.overall), ...skillScores },
        _marketing: row.consent_marketing ?? session?.consent_marketing ?? profile.consent_marketing ?? student.consent_marketing ?? false,
      };
    });
  }
  function tableRow(row) {
    const { _result, _profile, _scores, _marketing, ...visible } = row;
    return visible;
  }
  function uniqueStudents(items) {
    const found = new Map();
    for (const row of items) {
      const key = row.student_id || row.session_id;
      if (!found.has(key) || row.status === 'completed') found.set(key, row);
    }
    return [...found.values()];
  }
  function cefr(theta) {
    return theta == null ? null : CEFR[[0.5, 1.5, 2.5, 3.5, 4.5].filter((cut) => theta >= cut).length];
  }
  function summarize(items) {
    const all = uniqueStudents(items);
    const completed = all.filter((r) => r.status === 'completed');
    const reliable = completed.filter((r) => r.confidence_level !== 'low');
    const avg = Object.fromEntries(KEYS.map((key) => {
      const values = reliable.map((r) => r._scores[key]).filter((v) => v != null);
      return [key, values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length * 100) / 100 : null];
    }));
    const distribution = Object.fromEntries(CEFR.map((level) => [level, 0]));
    reliable.forEach((r) => { const level = r.cefr_overall || cefr(r._scores.overall); if (level in distribution) distribution[level]++; });
    return { participants: all.length, completed: completed.length, completion_rate: all.length ? completed.length / all.length : 0, avg, cefr_distribution: distribution, low_confidence: completed.filter((r) => r.confidence_level === 'low').length };
  }
  function groups(items, keyOf) {
    const map = new Map();
    items.forEach((r) => { const key = String(keyOf(r) || 'Chưa xác định'); if (!map.has(key)) map.set(key, []); map.get(key).push(r); });
    return [...map].map(([key, members]) => ({ key, ...summarize(members) })).sort((a, b) => a.key.localeCompare(b.key, 'vi', { numeric: true }));
  }
  function schoolView(school, items) {
    return { ...school, ward: school.ward || school.ward_name || '', province: school.province || school.province_name || provinces().find((p) => p.code === school.province_code)?.name || '', campaigns: db().campaigns.filter((c) => c.school_id === school.id).length, students: uniqueStudents(items.filter((r) => r.school_id === school.id)).length };
  }
  function campaignView(campaign, items) {
    const students = uniqueStudents(items.filter((r) => r.campaign_id === campaign.id));
    return { ...campaign, school_name: db().schools.find((s) => s.id === campaign.school_id)?.name || campaign.school_name || '', grades: campaign.grades || [], students: students.length, completed: students.filter((r) => r.status === 'completed').length };
  }
  function dashboard(items) {
    const consent = uniqueStudents(items).filter((r) => r._marketing === true || r._marketing === 1).length;
    const confidence = { high: 0, medium: 0, low: 0, unknown: 0 };
    const goals = {}, products = {};
    for (const row of uniqueStudents(items)) {
      if (row.status === 'completed') confidence[row.confidence_level in confidence ? row.confidence_level : 'unknown']++;
      for (const goal of new Set(row._profile.goals || [])) goals[goal] = (goals[goal] || 0) + 1;
      for (const product of row._result?.products || []) {
        const name = typeof product === 'string' ? product : product.id || product.key || product.code || product.name;
        const key = /ielts/i.test(name) ? 'easyielts' : /speakwell/i.test(name) ? 'speakwell' : /easypass/i.test(name) ? 'easypass' : /practice|ai tutor/i.test(name) ? 'practice' : /tutor/i.test(name) ? 'tutor' : name;
        if (key) products[key] = (products[key] || 0) + 1;
      }
    }
    return { summary: summarize(items), marketing_consent: consent, confidence, by_province: groups(items, (r) => r.province), by_grade_band: groups(items, (r) => r.grade == null ? null : r.grade <= 5 ? '3-5' : r.grade <= 8 ? '6-8' : '9-11'), by_school: groups(items, (r) => r.school_name), goals, products };
  }
  // Completed assessments of one school, shaped for the school portal. Class names are merged without regard to case or spacing.
  const HY_SCHOOL_ID = 'HY-SCHOOL-DEMO';
  function portalCohort(schoolId) {
    const accounts = window.ICanPortalAccounts;
    const school = db().schools.find((s) => s.id === schoolId);
    if (!school || !accounts) return null;
    const own = uniqueStudents(rows().filter((r) => r.school_id === schoolId));
    const spellings = new Map();
    own.forEach((r) => {
      const name = text(r.class_name) || (r.grade ? 'Khối ' + r.grade : 'Chưa có lớp');
      const key = accounts.classKey(name);
      if (!spellings.has(key)) spellings.set(key, new Map());
      spellings.get(key).set(name, (spellings.get(key).get(name) || 0) + 1);
    });
    const upper = (value) => (value.match(/[A-ZĐ]/g) || []).length;
    const canonical = new Map([...spellings].map(([key, counts]) => [key, [...counts].sort((a, b) => b[1] - a[1] || upper(b[0]) - upper(a[0]) || a[0].localeCompare(b[0]))[0][0]]));
    const classOf = (r) => canonical.get(accounts.classKey(text(r.class_name) || (r.grade ? 'Khối ' + r.grade : 'Chưa có lớp')));
    const score = (theta) => Math.max(0, Math.min(100, Math.round(theta * 200) / 10));
    const students = own.filter((r) => r.status === 'completed' && r._scores.overall != null).map((r) => {
      const overall = score(r._scores.overall);
      const skills = Object.fromEntries(['L', 'R', 'S', 'W'].map((key) => {
        const theta = r._scores[key];
        return [key, theta == null ? { score: overall, cefr: cefr(r._scores.overall) } : { score: score(theta), cefr: cefr(theta) }];
      }));
      return { id: r.student_id, school_id: schoolId, name: text(r.full_name) || 'Học sinh', grade: r.grade, class_name: classOf(r), skills, overall: { score: overall, cefr: cefr(r._scores.overall) } };
    });
    const dates = db().campaigns.filter((c) => c.school_id === schoolId).map((c) => c.test_date).filter(validDate).sort();
    const last = dates[dates.length - 1] || new Date().toISOString().slice(0, 10);
    const [year, month, day] = last.split('-').map(Number);
    const start = month >= 8 ? year : year - 1;
    return { school: { id: school.id, name: school.name, year: `${start}-${start + 1}`, date: `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}` }, students, classes: mergeClassNames([...canonical.values()], school) };
  }
  // Classes the admin created for a school are merged with the classes seen in saved assessments, the admin's spelling wins.
  function mergeClassNames(seen, school) {
    const accounts = window.ICanPortalAccounts;
    const merged = new Map(seen.map((name) => [accounts.classKey(name), name]));
    for (const item of school?.classes || []) merged.set(accounts.classKey(item.name), item.name);
    return [...merged.values()];
  }
  D.portalCohort = portalCohort;
  // Teacher accounts and campaigns choose from the class list the admin created. A school without one falls back to the classes seen in saved assessments.
  window.ICanPortalAccounts?.register({ classes: (schoolId) => {
    const school = db().schools.find((s) => s.id === schoolId);
    if (!school) return null;
    if ((school.classes || []).length) return school.classes.map((item) => item.name);
    return portalCohort(schoolId)?.classes || [];
  } });
  // A class typed by a school account is added to the school's class list. A school that had no list yet keeps the classes seen in its assessments.
  window.ICanPortalAccounts?.register({ addClasses: (schoolId, names) => {
    const school = db().schools.find((s) => s.id === schoolId);
    if (!school) return false;
    const accounts = window.ICanPortalAccounts;
    if (!Array.isArray(school.classes) || !school.classes.length) school.classes = (portalCohort(schoolId)?.classes || []).map((name) => ({ id: D.uid('class'), grade: Number((/^\s*(\d{1,2})/.exec(name) || [])[1]) || null, name, teacher_name: '' }));
    for (const name of names) {
      if (school.classes.some((item) => accounts.classKey(item.name) === accounts.classKey(name))) continue;
      school.classes.push({ id: D.uid('class'), grade: Number((/^\s*(\d{1,2})/.exec(name) || [])[1]) || null, name, teacher_name: '' });
    }
    audit('school_class_add', school.id, { names }); D.save();
    return true;
  } });
  const gradeOfName = (name) => { const match = /^\s*(\d{1,2})/.exec(String(name)); return match ? Number(match[1]) : null; };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const staffAccounts = () => db().users.filter((u) => u.role === 'staff' && u.active !== false).map((u) => ({ username: u.username, name: u.display_name || u.name || u.username }));
  function assignee(username) {
    const key = text(username);
    if (!key) return null;
    const user = staffAccounts().find((u) => u.username.toLowerCase() === key.toLowerCase());
    if (!user) return fail(400, 'Không tìm thấy tài khoản nhân viên GE này, bạn hãy chọn lại trong danh sách.', 'unknown_staff');
    return user;
  }
  // The class list of a school as staff see it, each class with its teacher name and the portal accounts that cover it.
  function classSetup(schoolId) {
    const accounts = window.ICanPortalAccounts;
    const school = db().schools.find((s) => s.id === schoolId);
    const people = accounts ? accounts.list(schoolId).filter((a) => a.active && a.role === 'teacher') : [];
    const covers = (account, name) => account.classes.some((c) => accounts.classKey(c) === accounts.classKey(name)) || account.grades.includes(gradeOfName(name));
    const classes = [...(school?.classes || [])].sort((a, b) => a.grade - b.grade || String(a.name).localeCompare(String(b.name), 'vi', { numeric: true }))
      .map((item) => ({ id: item.id, grade: item.grade, name: item.name, teacher_name: item.teacher_name || '', accounts: people.filter((a) => covers(a, item.name)).map((a) => a.username) }));
    return { classes, accounts: people };
  }
  // Plans a bulk import of classes and teacher accounts without touching any data, so the same checks serve the preview and the real run.
  function planImport(school, rowsIn) {
    const accounts = window.ICanPortalAccounts;
    const errors = [], classes = [], seen = new Map(), teachers = new Map();
    const existingKey = new Map((school.classes || []).map((item) => [accounts.classKey(item.name), item]));
    rowsIn.forEach((row, index) => {
      const line = Number(row.line) || index + 2;
      const grade = Number((/\d+/.exec(String(row.grade ?? '')) || [])[0]);
      const name = text(row.name).replace(/\s+/g, '');
      const username = text(row.username).toLowerCase();
      const teacherName = text(row.teacher_name);
      const problem = (message) => errors.push({ line, message });
      if (!Number.isInteger(grade) || !name) return problem('Thiếu khối hoặc tên lớp, mỗi dòng cần có cả hai cột này.');
      if (grade < 3 || grade > 11) return problem(`Khối ${grade} chưa hợp lệ, khối lớp cần nằm trong phạm vi từ lớp 3 đến lớp 11.`);
      if (name.length > 20 || gradeOfName(name) !== grade) return problem(`Tên lớp ${name} cần bắt đầu bằng số khối ${grade}, ví dụ ${grade}A1.`);
      if (teacherName.length > 120) return problem('Tên giáo viên phụ trách tối đa 120 ký tự.');
      if (username && !/^[a-z0-9][a-z0-9._-]{2,63}$/.test(username)) return problem(`Tên đăng nhập ${username} cần có từ 3 đến 64 ký tự, gồm chữ thường, số, dấu chấm, gạch dưới hoặc gạch ngang.`);
      const key = accounts.classKey(name);
      if (seen.has(key)) return problem(`Lớp ${name} đã xuất hiện ở dòng ${seen.get(key)}, mỗi lớp chỉ khai báo một lần.`);
      seen.set(key, line);
      const current = existingKey.get(key);
      classes.push({ line, grade, name: current ? current.name : name, teacher_name: teacherName, username, action: current ? 'update' : 'create' });
      if (username) {
        if (!teachers.has(username)) teachers.set(username, { username, name: teacherName, classes: [], line });
        const entry = teachers.get(username);
        if (!entry.name && teacherName) entry.name = teacherName;
        entry.classes.push(current ? current.name : name);
      }
    });
    const people = [];
    for (const entry of teachers.values()) {
      const record = accounts.get(entry.username);
      if (record && (record.school_id !== school.id || record.role !== 'teacher' || record.active === false)) {
        errors.push({ line: entry.line, message: `Tên đăng nhập ${entry.username} đã được dùng cho tài khoản khác, vui lòng chọn tên khác.` });
        continue;
      }
      people.push({ username: entry.username, name: entry.name || (record && record.name) || '', classes: entry.classes, action: record ? 'update' : 'create', previous: record ? [...(record.classes || [])] : [] });
    }
    errors.sort((a, b) => a.line - b.line);
    return { classes, accounts: people, errors };
  }
  // Campaigns of one school as the school portal shows them, with the window they are in today.
  function portalCampaigns(schoolId) {
    const all = rows(), day = today();
    return db().campaigns.filter((c) => c.school_id === schoolId).map((c) => {
      const info = campaignView(c, all), start = c.start_date || c.test_date, end = c.end_date || '';
      const window_ = c.status !== 'open' ? 'closed' : end && day < start ? 'upcoming' : end && day > end ? 'ended' : 'open';
      return { id: c.id, name: c.name || '', start_date: start, end_date: end || start, status: c.status, window: window_, grades: [...(c.grades || [])], classes: [...(c.classes || [])], teacher: c.teacher || '', join_code: c.join_code, students: info.students, completed: info.completed };
    }).sort((a, b) => b.start_date.localeCompare(a.start_date));
  }
  D.portalCampaigns = portalCampaigns;
  // Students of one campaign as the lists show them. classes = null means every class, otherwise only those classes (a teacher's scope).
  function campaignStudents(campaignId, classes) {
    const accounts = window.ICanPortalAccounts;
    const allowed = classes ? new Set(classes.map((c) => accounts.classKey(c))) : null;
    return uniqueStudents(rows().filter((r) => r.campaign_id === campaignId))
      .filter((r) => !allowed || allowed.has(accounts.classKey(r.class_name || '')))
      .map((r) => ({ session_id: r.session_id, student_id: r.student_id, full_name: r.full_name, class_name: r.class_name || '', grade: r.grade, phone: r.contact_phone || '', status: r.status === 'completed' ? 'completed' : 'active', section: r.section || null, cefr: r.cefr_overall || null }))
      .sort((a, b) => String(a.class_name).localeCompare(String(b.class_name), 'vi', { numeric: true }) || String(a.full_name).localeCompare(String(b.full_name), 'vi'));
  }
  D.campaignStudents = campaignStudents;
  // The public result link of one student. It is made once and reused, never rotated.
  async function resultLinkFor(sessionId, actor) {
    const session = sessionFor(sessionId);
    if (!session) return fail(404, 'Không tìm thấy bài làm.', 'session_not_found');
    if (session.status !== 'completed') return fail(409, 'Học sinh chưa hoàn thành bài kiểm tra.', 'session_not_completed');
    if (!session.result_token || !db().results[session.result_token]) {
      if (!session.result_token) session.result_token = D.uid('result');
      const made = await D.makeResult(session);
      const result = made?.result || made;
      if (result && !db().results[session.result_token]) db().results[session.result_token] = result;
      if (!db().results[session.result_token]) return fail(409, 'Chưa tạo được báo cáo.', 'result_not_ready');
    }
    audit('result_link', session.student?.student_id || sessionId, { by: actor || undefined });
    D.save();
    return session.result_token;
  }
  D.resultLinkFor = resultLinkFor;
  // Public aggregate report link of a school, or of one class of it. Made once, never rotated by asking for it again.
  function publicReportToken(schoolId, className) {
    const accounts = window.ICanPortalAccounts;
    const school = getSchool(schoolId);
    if (!className) { if (!school.report_token) { school.report_token = D.uid('school-report'); D.save(); } return school.report_token; }
    const known = (school.classes || []).map((c) => c.name).concat(portalCohort(schoolId)?.classes || []).find((n) => accounts.classKey(n) === accounts.classKey(className));
    if (!known) return fail(404, 'Trường chưa có lớp này.', 'class_not_found');
    school.class_report_tokens = school.class_report_tokens || {};
    const key = accounts.classKey(known);
    if (!school.class_report_tokens[key]) { school.class_report_tokens[key] = { class_name: known, token: D.uid('class-report') }; D.save(); }
    return school.class_report_tokens[key].token;
  }
  D.publicReportToken = publicReportToken;
  function schoolsCsv() {
    initCollections(); auth(false);
    const all = rows();
    const escape = (value) => '"' + String(value == null ? '' : value).replace(/^[=+@-]/, "'$&").replace(/"/g, '""') + '"';
    const origin = (globalThis.location && globalThis.location.origin) || '';
    const head = ['School ID', 'Tên trường', 'Tỉnh/Thành phố', 'Nhân viên GE phụ trách', 'Mã đợt kiểm tra', 'Tên đợt', 'Từ ngày', 'Đến ngày', 'Khối', 'Lớp', 'Trạng thái đợt', 'Học sinh tham gia', 'Hoàn thành', 'Đang làm bài', 'Link báo cáo trường'];
    const table = [head];
    for (const school of db().schools) {
      if (!school.report_token) school.report_token = D.uid('school-report');
      const view = schoolView(school, all);
      const link = `${origin}/#/school/${school.report_token}`;
      const base = [school.id, school.name, view.province, school.ge_staff_name || ''];
      const list = db().campaigns.filter((c) => c.school_id === school.id);
      if (!list.length) table.push([...base, '', '', '', '', '', '', 'Chưa có đợt', 0, 0, 0, link]);
      for (const c of list) {
        const info = campaignView(c, all);
        table.push([...base, c.join_code, c.name || '', c.start_date || c.test_date, c.end_date || c.test_date, (c.grades || []).join(', '), (c.classes || []).join(', '), c.status === 'open' ? 'Đang mở' : 'Đã đóng', info.students, info.completed, info.students - info.completed, link]);
      }
    }
    D.save();
    return '\uFEFF' + table.map((line) => line.map(escape).join(',')).join('\r\n') + '\r\n';
  }
  D.schoolsCsv = schoolsCsv;
  function portalSchool(schoolId) {
    if (schoolId === HY_SCHOOL_ID) return;
    getSchool(schoolId);
  }
  function validDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(value + 'T00:00:00Z');
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }
  function code6() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code;
    do { code = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join(''); }
    while (db().campaigns.some((c) => c.join_code === code));
    return code;
  }
  function deleteSessions(predicate) {
    const ids = new Set(); let sessions = 0, results = 0;
    for (const [token, session] of Object.entries(db().sessions)) {
      if (!predicate(session)) continue;
      ids.add(session.student?.student_id);
      if (session.result_token && db().results[session.result_token]) { delete db().results[session.result_token]; results++; }
      delete db().sessions[token]; sessions++;
    }
    for (const [token, result] of Object.entries(db().results)) {
      if (ids.has((result.result || result).student?.student_id)) { delete db().results[token]; results++; }
    }
    // Consultation requests carry a phone number, so they leave with the student.
    db().consult_leads = (db().consult_leads || []).filter((lead) => !ids.has(lead.student_id));
    return { students: ids.size, sessions, results };
  }
  const toHex = (buffer) => Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
  const fromHex = (hex) => Uint8Array.from(hex.match(/../g) || [], (h) => parseInt(h, 16));
  // Without a secret file the admin keeps the demo password. With one, only the PBKDF2 hash of the real password is compared.
  async function adminPasswordOk(password) {
    const secret = window.ICanAdminSecret;
    if (!secret) return password === 'demo123';
    const subtle = globalThis.crypto && globalThis.crypto.subtle;
    if (!subtle || typeof password !== 'string' || !password) return false;
    const key = await subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(secret.salt), iterations: secret.iterations }, key, 256);
    const got = toHex(bits);
    let diff = got.length ^ secret.hash.length;
    for (let i = 0; i < got.length; i++) diff |= got.charCodeAt(i) ^ (secret.hash.charCodeAt(i) || 0);
    return diff === 0;
  }
  function confirmId(body, id) {
    if (text(body.confirm) !== id) return fail(400, 'Bạn hãy nhập đúng mã của mục cần xóa để xác nhận thao tác với dữ liệu.', 'confirmation_required');
  }
  function validateDemoPassword(value) {
    if (value != null && value !== '' && value !== 'demo123') return fail(400, 'Mật khẩu chưa đáp ứng cấu hình tài khoản hiện tại.', 'demo_password_only');
    return 'demo123';
  }
  function getHeader(options, name) {
    const entries = options.headers;
    if (entries && typeof entries.get === 'function') return entries.get(name);
    return Object.entries(entries || {}).find(([key]) => key.toLowerCase() === name)?.[1];
  }
  D.csvExport = function csvExport() {
    initCollections(); auth(false);
    const data = dashboard(rows());
    const escape = (value) => '"' + String(value == null ? '' : value).replace(/^[=+@-]/, "'$&").replace(/"/g, '""') + '"';
    const table = [['Loại nhóm', 'Nhóm', 'Tham gia', 'Hoàn thành', 'Tỷ lệ hoàn thành', 'Tổng thể', 'Nghe', 'Đọc', 'Nói', 'Viết']];
    for (const [kind, list] of [['Tỉnh/thành', data.by_province], ['Nhóm lớp', data.by_grade_band], ['Trường', data.by_school]]) {
      list.forEach((g) => table.push([kind, g.key, g.participants, g.completed, Math.round(g.completion_rate * 100) + '%', ...KEYS.map((key) => g.avg[key])]));
    }
    return '\uFEFF' + table.map((line) => line.map(escape).join(',')).join('\r\n') + '\r\n';
  };
  D.staffRequest = async function staffRequest(path, options = {}) {
    initCollections();
    const url = new URL(path, 'https://local.demo');
    const route = url.pathname.replace(/\/$/, '');
    const method = String(options.method || 'GET').toUpperCase();
    const body = bodyOf(options);
    const match = (pattern) => route.match(pattern);
    if (route === '/api/catalog/provinces' && method === 'GET') return D.ok({ provinces: provinces() });
    if (route === '/api/catalog/wards' && method === 'GET') {
      const province = url.searchParams.get('province');
      const source = D.catalog?.wards?.[province] || db().catalog?.wards?.[province] || FALLBACK_WARDS[province] || [];
      return D.ok({ wards: source.map((ward) => typeof ward === 'string' ? { name: ward } : ward) });
    }
    if (route === '/api/staff/login' && method === 'POST') {
      const username = text(body.username).toLowerCase();
      // The root admin has its own password, kept as a salted PBKDF2 hash in src/admin-secret.js. Every other demo account keeps demo123.
      const root = username === 'admin';
      if (!(root ? await adminPasswordOk(body.password) : body.password === 'demo123')) return fail(401, 'Tên đăng nhập hoặc mật khẩu không đúng.', 'invalid_credentials');
      let user = db().users.find((u) => text(u.username).toLowerCase() === username);
      if (!user && username === 'admin') user = { id: 'admin-root', username: 'admin', display_name: 'Quản trị viên', role: 'admin', active: true, password: 'demo123' };
      if (!user && username === 'staff') user = { id: 'staff-demo', username: 'staff', display_name: 'Nhân viên GE', role: 'staff', active: true, password: 'demo123' };
      const shared = username === 'ge demo' && db().shared_login === true;
      if (shared) user = { id: 'ge-shared-demo', username: 'GE Demo', display_name: 'Nhân viên GE', role: 'staff', active: true, shared: true };
      if (!user || !user.active || (!root && user.password && user.password !== 'demo123')) return fail(401, 'Tên đăng nhập hoặc mật khẩu không đúng, hoặc tài khoản đã khóa.', 'invalid_credentials');
      user.last_login_at = stamp();
      db().me = { ...meView(user), shared: !!user.shared };
      audit('staff_login', user.id, { role: user.role }); D.save();
      return D.ok(meView(db().me));
    }
    if (route === '/api/staff/logout' && method === 'POST') { db().me = null; D.save(); return D.ok({ logged_out: true }); }
    if (route === '/api/school-report' && method === 'GET') {
      const token = getHeader(options, 'x-report-token');
      let school = token && db().schools.find((s) => s.report_token === token);
      let onlyClass = null;
      if (!school && token) {
        school = db().schools.find((s) => Object.values(s.class_report_tokens || {}).some((entry) => entry.token === token));
        if (school) onlyClass = Object.values(school.class_report_tokens).find((entry) => entry.token === token).class_name;
      }
      if (!school) return fail(404, 'Link báo cáo không hợp lệ hoặc đã được cấp lại.', 'report_not_found');
      const accounts = window.ICanPortalAccounts;
      const items = rows().filter((r) => r.school_id === school.id && (!onlyClass || accounts.classKey(r.class_name || '') === accounts.classKey(onlyClass)));
      const weak = new Map();
      for (const row of uniqueStudents(items).filter((r) => r.status === 'completed')) {
        const labels = new Set((row._result?.improvements || []).map((x) => x.label_vi).filter(Boolean));
        if (!labels.size) {
          const scores = Object.entries(row._scores).filter(([k, v]) => k !== 'overall' && v != null).sort((a, b) => a[1] - b[1]);
          if (scores[0]) labels.add('Kỹ năng ' + SKILLS[scores[0][0]]);
        }
        labels.forEach((label) => weak.set(label, (weak.get(label) || 0) + 1));
      }
      const denominator = summarize(items).completed || 1;
      return D.ok({ school: { id: school.id, name: school.name }, scope_class: onlyClass, summary: summarize(items), by_grade: groups(items, (r) => r.grade), by_class: groups(items, (r) => r.class_name), by_campaign: groups(items, (r) => { const c = db().campaigns.find((x) => x.id === r.campaign_id); return c ? c.name || c.test_date : r.test_date; }), weak_competencies: [...weak].map(([label_vi, students]) => ({ label_vi, students, share: students / denominator })).sort((a, b) => b.students - a.students), note_vi: 'Báo cáo được tổng hợp từ dữ liệu trên thiết bị này. Mức CEFR mang tính tham chiếu và chưa được hiệu chuẩn.' });
    }
    if (!route.startsWith('/api/staff/') && !route.startsWith('/api/admin/')) return undefined;
    const me = auth(route.startsWith('/api/admin/'));
    if (route === '/api/staff/me' && method === 'GET') return D.ok(meView(me));
    if (route === '/api/staff/schools' && method === 'GET') { const all = rows(); return D.ok({ schools: db().schools.map((s) => schoolView(s, all)) }); }
    if (route === '/api/staff/schools' && method === 'POST') {
      const name = text(body.name), ward = text(body.ward_name || body.ward);
      const province = provinces().find((p) => String(p.code) === String(body.province_code));
      if (name.length < 2 || name.length > 160 || ward.length < 2 || ward.length > 160 || !province) return fail(400, 'Vui lòng chọn tỉnh/thành, nhập xã/phường và tên trường hợp lệ.', 'invalid_school');
      if (!['public', 'private'].includes(body.ownership || 'public') || (body.program && !PROGRAMS.includes(body.program))) return fail(400, 'Loại hình hoặc chương trình không hợp lệ.', 'invalid_school');
      const duplicate = db().schools.find((s) => norm(s.name) === norm(name) && (s.province_code === province.code || s.province === province.name) && norm(s.ward || s.ward_name) === norm(ward));
      if (duplicate) { try { return fail(409, 'Trường đã có trong hệ thống.', 'school_exists'); } catch (e) { e.data = { ...(e.data || {}), school_id: duplicate.id }; throw e; } }
      const school = { id: D.uid('sch'), name, ward, ward_name: ward, province_code: province.code, province: province.name, ownership: body.ownership || 'public', specialized: body.specialized === true, program: body.program || null, verified: body.verified !== false, created_at: stamp() };
      const staff = assignee(body.ge_staff); if (staff) { school.ge_staff_username = staff.username; school.ge_staff_name = staff.name; }
      db().schools.push(school); audit('school_create', school.id, staff ? { ge_staff: staff.username } : undefined); D.save(); return D.ok({ school: schoolView(school, []) }, 201);
    }
    let parts = match(/^\/api\/staff\/schools\/([^/]+)\/report-link$/);
    if (parts && method === 'POST') { const school = getSchool(decodeURIComponent(parts[1])); school.report_token = D.uid('school-report'); audit('school_report_link', school.id); D.save(); return D.ok({ report_token: school.report_token }); }
    if (route === '/api/staff/staff-accounts' && method === 'GET') return D.ok({ staff: staffAccounts() });
    if (route === '/api/staff/school-setup' && method === 'GET') {
      const schoolId = text(url.searchParams.get('school_id')); getSchool(schoolId);
      return D.ok(classSetup(schoolId));
    }
    if (route === '/api/staff/schools-export.csv' && method === 'GET') return D.ok(schoolsCsv());
    if (route === '/api/staff/campaigns' && method === 'GET') {
      const schoolId = url.searchParams.get('school_id'), all = rows();
      return D.ok({ campaigns: db().campaigns.filter((c) => !schoolId || c.school_id === schoolId).map((c) => campaignView(c, all)) });
    }
    if (route === '/api/staff/campaigns' && method === 'POST') {
      const school = getSchool(body.school_id);
      const accounts = window.ICanPortalAccounts;
      const start = text(body.start_date || body.test_date), end = text(body.end_date) || start;
      if (!validDate(start) || !validDate(end)) return fail(400, 'Bạn hãy chọn ngày bắt đầu và ngày kết thúc hợp lệ cho đợt kiểm tra.', 'invalid_campaign');
      if (end < start) return fail(400, 'Ngày kết thúc cần cùng ngày hoặc sau ngày bắt đầu của đợt kiểm tra.', 'invalid_date_range');
      let teacher = text(body.teacher), teacherAccount = null;
      let classes = [];
      if (text(body.teacher_account)) {
        teacherAccount = accounts.get(text(body.teacher_account));
        if (!teacherAccount || teacherAccount.school_id !== school.id || teacherAccount.role !== 'teacher' || teacherAccount.active === false) return fail(400, 'Tài khoản giáo viên này không thuộc trường đã chọn, bạn hãy chọn lại.', 'unknown_teacher');
        teacher = teacherAccount.name || teacherAccount.username;
      }
      const wanted = Array.isArray(body.classes) ? body.classes.filter((c) => text(c)) : [];
      if (wanted.length) {
        classes = accounts.resolveClasses(school.id, wanted);
        if (teacherAccount) {
          const known = (name) => (teacherAccount.classes || []).some((c) => accounts.classKey(c) === accounts.classKey(name)) || (teacherAccount.grades || []).includes(gradeOfName(name));
          const outside = classes.filter((name) => !known(name));
          if (outside.length) return fail(400, `Giáo viên ${teacher} chưa phụ trách lớp ${outside.join(', ')}, bạn hãy chọn lớp thuộc tài khoản này.`, 'class_not_assigned');
        }
      } else if (teacherAccount) {
        classes = accounts.classes(school.id).filter((name) => (teacherAccount.classes || []).some((c) => accounts.classKey(c) === accounts.classKey(name)) || (teacherAccount.grades || []).includes(gradeOfName(name)));
        if (!classes.length) return fail(400, 'Tài khoản giáo viên này chưa có lớp phụ trách, bạn hãy gắn lớp trước khi tạo đợt.', 'classes_required');
      }
      const grades = classes.length ? [...new Set(classes.map(gradeOfName))].sort((a, b) => a - b) : (Array.isArray(body.grades) ? [...new Set(body.grades.map(Number))].sort((a, b) => a - b) : []);
      if (!grades.length || grades.some((g) => !Number.isInteger(g) || g < 3 || g > 11) || teacher.length > 160 || text(body.name).length > 160) return fail(400, 'Bạn hãy chọn ít nhất một lớp hoặc một khối trong phạm vi từ lớp 3 đến lớp 11.', 'invalid_campaign');
      const campaign = { id: D.uid('campaign'), school_id: school.id, school_name: school.name, name: text(body.name), test_date: start, start_date: start, end_date: end, teacher, teacher_account: teacherAccount ? teacherAccount.username : null, classes, ge_staff: school.ge_staff_name || me.name, grades, join_code: code6(), status: 'open', created_at: stamp() };
      db().campaigns.push(campaign); audit('campaign_create', campaign.id, { school_id: school.id, start, end, classes: classes.length }); D.save(); return D.ok({ campaign: campaignView(campaign, []) }, 201);
    }
    parts = match(/^\/api\/staff\/campaigns\/([^/]+)$/);
    if (parts && (method === 'GET' || method === 'PATCH')) {
      const campaign = getCampaign(decodeURIComponent(parts[1]));
      if (method === 'PATCH') {
        if (!['open', 'closed'].includes(body.status)) return fail(400, 'Trạng thái phải là open hoặc closed.', 'invalid_status');
        campaign.status = body.status; audit('campaign_update', campaign.id, { status: campaign.status }); D.save();
      }
      const all = rows(); return D.ok({ campaign: campaignView(campaign, all), students: all.filter((r) => r.campaign_id === campaign.id).map(tableRow), consult_leads: (db().consult_leads || []).filter((l) => l.campaign_id === campaign.id).sort((x, y) => y.created_at - x.created_at).map(({ result_token, ...lead }) => lead) });
    }
    parts = match(/^\/api\/staff\/sessions\/([^/]+)\/result-link$/);
    if (parts && method === 'POST') return D.ok({ result_token: await resultLinkFor(decodeURIComponent(parts[1]), me.username) });
    if (route === '/api/staff/dashboard' && method === 'GET') return D.ok(dashboard(rows()));
    if (route === '/api/staff/export.csv' && method === 'GET') return D.ok(D.csvExport());
    if (route === '/api/admin/overview' && method === 'GET') {
      const all = uniqueStudents(rows()), users = db().users.filter((u) => u.username !== 'admin');
      const bank = D.bank?.items || D.bank || db().bank?.items || [];
      return D.ok({ schools: db().schools.length, test_schools: db().schools.filter((s) => s.is_test || /^THCS Live/i.test(s.name)).length, campaigns_open: db().campaigns.filter((c) => c.status === 'open').length, campaigns_closed: db().campaigns.filter((c) => c.status === 'closed').length, students: all.length, sessions_completed: Object.values(db().sessions).filter((s) => s.status === 'completed').length, sessions_active: Object.values(db().sessions).filter((s) => s.status !== 'completed').length, users: users.length, admins: users.filter((u) => u.role === 'admin').length, shared_login: db().shared_login === true, bank_items: Array.isArray(bank) ? bank.length : Object.values(bank).reduce((n, value) => n + (Array.isArray(value) ? value.length : 0), 0), scoring_errors: Object.values(db().results).reduce((n, value) => n + ((value.result || value).scoring_issues || []).length, 0) });
    }
    if (route === '/api/admin/settings' && method === 'PATCH') {
      if (typeof body.shared_login !== 'boolean') return fail(400, 'Giá trị shared_login phải là true hoặc false.', 'invalid_setting');
      db().shared_login = body.shared_login; audit('settings_update', 'shared_login', { enabled: body.shared_login });
      if (!body.shared_login && db().me?.shared) db().me = null;
      D.save(); return D.ok({ shared_login: db().shared_login });
    }
    if (route === '/api/admin/users' && method === 'GET') return D.ok({ users: db().users.filter((u) => u.username !== 'admin').map(publicUser) });
    if (route === '/api/admin/users' && method === 'POST') {
      const username = text(body.username).toLowerCase(), display_name = text(body.display_name);
      if (!/^[a-z0-9][a-z0-9._-]{2,63}$/.test(username) || display_name.length < 2 || display_name.length > 100 || !['staff', 'admin'].includes(body.role || 'staff')) return fail(400, 'Tên đăng nhập cần có từ 3 đến 64 ký tự, gồm chữ, số, dấu chấm, gạch dưới hoặc gạch ngang. Bạn cũng cần nhập tên hiển thị và chọn vai trò phù hợp cho tài khoản.', 'invalid_user');
      if (['admin', 'staff'].includes(username) || db().users.some((u) => u.username.toLowerCase() === username)) return fail(409, 'Tên đăng nhập đã được sử dụng.', 'user_exists');
      const user = { id: D.uid('user'), username, display_name, role: body.role || 'staff', password: validateDemoPassword(body.password), active: true, created_at: stamp(), last_login_at: null };
      db().users.push(user); audit('user_create', user.id, { username, role: user.role }); D.save(); return D.ok({ user: publicUser(user), password: 'demo123' }, 201);
    }
    parts = match(/^\/api\/admin\/users\/([^/]+)$/);
    if (parts && method === 'PATCH') {
      const user = db().users.find((u) => u.id === decodeURIComponent(parts[1]));
      if (!user) return fail(404, 'Không tìm thấy tài khoản.', 'user_not_found');
      if (user.username === 'admin' || (user.id === me.id && (body.active === false || body.role === 'staff'))) return fail(409, 'Bạn không thể khóa hoặc hạ quyền của tài khoản quản trị đang sử dụng để tránh gián đoạn phiên làm việc.', 'admin_protected');
      if (body.role != null && !['staff', 'admin'].includes(body.role)) return fail(400, 'Vai trò không hợp lệ.', 'invalid_role');
      if (body.active != null && typeof body.active !== 'boolean') return fail(400, 'Trạng thái tài khoản không hợp lệ.', 'invalid_active');
      if (body.reset_password != null && typeof body.reset_password !== 'boolean') return fail(400, 'Yêu cầu đặt lại mật khẩu không hợp lệ.', 'invalid_reset');
      if (body.role != null) user.role = body.role;
      if (body.active != null) user.active = body.active;
      if (body.reset_password) user.password = 'demo123';
      audit('user_update', user.id, { role: user.role, active: user.active, reset_password: !!body.reset_password }); D.save();
      return D.ok({ user: publicUser(user), ...(body.reset_password ? { password: 'demo123' } : {}) });
    }
    if (route === '/api/admin/students' && method === 'GET') {
      const query = norm(url.searchParams.get('q'));
      return D.ok({ students: rows().filter((r) => !query || norm([r.full_name, r.school_name, r.student_id, r.session_id, r.class_name].join(' ')).includes(query)).slice(0, 200).map(tableRow) });
    }
    parts = match(/^\/api\/admin\/students\/([^/]+)$/);
    if (parts && method === 'DELETE') {
      const id = decodeURIComponent(parts[1]); confirmId(body, id);
      if (!rows().some((r) => r.student_id === id)) return fail(404, 'Không tìm thấy học sinh.', 'student_not_found');
      const deleted = deleteSessions((s) => s.student?.student_id === id); audit('student_delete', id, deleted); D.save(); return D.ok({ deleted });
    }
    parts = match(/^\/api\/admin\/campaigns\/([^/]+)$/);
    if (parts && method === 'DELETE') {
      const id = decodeURIComponent(parts[1]), campaign = getCampaign(id); confirmId(body, id);
      const deleted = deleteSessions((s) => (s.campaign_id || s.student?.campaign_id) === campaign.id);
      db().campaigns = db().campaigns.filter((c) => c.id !== id); audit('campaign_delete', id, deleted); D.save(); return D.ok({ deleted: { ...deleted, campaigns: 1 } });
    }
    parts = match(/^\/api\/admin\/schools\/([^/]+)$/);
    if (parts && (method === 'PATCH' || method === 'DELETE')) {
      const id = decodeURIComponent(parts[1]), school = getSchool(id);
      if (method === 'PATCH') {
        // Any mix of fields may be sent: the GE staff member in charge, the name, the place, the kind of school and its programme.
        const changes = {};
        if (body.ge_staff !== undefined) {
          const staff = assignee(body.ge_staff);
          school.ge_staff_username = staff ? staff.username : null; school.ge_staff_name = staff ? staff.name : null;
          changes.ge_staff = school.ge_staff_username;
        }
        const next = { name: school.name, ward: school.ward || school.ward_name || '', province_code: school.province_code, province: school.province };
        if (body.name !== undefined) {
          next.name = text(body.name);
          if (next.name.length < 2 || next.name.length > 160) return fail(400, 'Tên trường cần từ 2 đến 160 ký tự.', 'invalid_school_name');
        }
        const wardGiven = body.ward_name !== undefined || body.ward !== undefined;
        if (wardGiven) {
          next.ward = text(body.ward_name ?? body.ward);
          if (next.ward.length < 2 || next.ward.length > 160) return fail(400, 'Xã/phường cần từ 2 đến 160 ký tự.', 'invalid_ward');
        }
        if (body.province_code !== undefined) {
          const place = provinces().find((p) => String(p.code) === String(body.province_code));
          if (!place) return fail(400, 'Vui lòng chọn tỉnh hoặc thành phố trong danh sách.', 'invalid_province');
          next.province_code = place.code; next.province = place.name;
        }
        if (body.ownership !== undefined && !['public', 'private'].includes(body.ownership)) return fail(400, 'Loại hình trường chỉ có thể là công lập hoặc tư thục.', 'invalid_school');
        if (body.program !== undefined && body.program !== null && body.program !== '' && !PROGRAMS.includes(body.program)) return fail(400, 'Chương trình tiếng Anh chưa hợp lệ, vui lòng chọn lại.', 'invalid_school');
        const infoChanged = ['name', 'ward_name', 'ward', 'province_code', 'ownership', 'specialized', 'program'].some((key) => body[key] !== undefined);
        if (infoChanged) {
          if (db().schools.some((s) => s.id !== id && norm(s.name) === norm(next.name) && (s.province_code === next.province_code || s.province === next.province) && norm(s.ward || s.ward_name) === norm(next.ward))) return fail(409, 'Địa phương này đã có trường cùng tên, vui lòng kiểm tra lại thông tin.', 'school_exists');
          const renamed = next.name !== school.name;
          Object.assign(school, { name: next.name, ward: next.ward, ward_name: next.ward, province_code: next.province_code, province: next.province });
          if (body.ownership !== undefined) school.ownership = body.ownership;
          if (body.specialized !== undefined) school.specialized = body.specialized === true;
          if (body.program !== undefined) school.program = body.program || null;
          if (renamed) {
            db().campaigns.filter((c) => c.school_id === id).forEach((c) => { c.school_name = next.name; });
            Object.values(db().sessions).filter((s) => (s.school_id || s.student?.school_id) === id).forEach((s) => { s.student.school_name = next.name; });
            Object.values(db().results).forEach((value) => { const r = value.result || value; if (r.student?.school_id === id) r.student.school_name = next.name; });
          }
          Object.assign(changes, { name: school.name, ward: school.ward, province: school.province, ownership: school.ownership, specialized: !!school.specialized, program: school.program || null });
        }
        audit(infoChanged ? 'school_update' : 'school_staff_assign', id, changes); D.save(); return D.ok({ school: schoolView(school, rows()) });
      }
      confirmId(body, id);
      const campaignIds = new Set(db().campaigns.filter((c) => c.school_id === id).map((c) => c.id));
      const deleted = deleteSessions((s) => (s.school_id || s.student?.school_id) === id || campaignIds.has(s.campaign_id || s.student?.campaign_id));
      db().campaigns = db().campaigns.filter((c) => c.school_id !== id); db().schools = db().schools.filter((s) => s.id !== id);
      audit('school_delete', id, { ...deleted, campaigns: campaignIds.size }); D.save(); return D.ok({ deleted: { ...deleted, campaigns: campaignIds.size, schools: 1 } });
    }
    if (route === '/api/admin/school-classes' && method === 'POST') {
      const school = getSchool(text(body.school_id));
      const accounts = window.ICanPortalAccounts;
      const action = text(body.action) || 'add';
      school.classes = Array.isArray(school.classes) ? school.classes : [];
      const grade = Number(body.grade), name = text(body.name).replace(/\s+/g, '');
      const duplicate = (id) => school.classes.some((c) => c.id !== id && accounts.classKey(c.name) === accounts.classKey(name));
      if (action === 'remove') {
        const item = school.classes.find((c) => c.id === text(body.class_id));
        if (!item) return fail(404, 'Không tìm thấy lớp này trong trường.', 'class_not_found');
        const used = db().campaigns.find((c) => c.school_id === school.id && (c.classes || []).some((n) => accounts.classKey(n) === accounts.classKey(item.name)));
        if (used) return fail(409, `Lớp ${item.name} đang nằm trong đợt kiểm tra ${used.name || used.join_code}, bạn hãy xóa hoặc đổi đợt trước khi xóa lớp.`, 'class_in_use');
        school.classes = school.classes.filter((c) => c.id !== item.id);
        audit('school_class_remove', school.id, { name: item.name }); D.save(); return D.ok({ removed: item.name });
      }
      if (!Number.isInteger(grade) || grade < 3 || grade > 11) return fail(400, 'Khối lớp cần nằm trong phạm vi từ lớp 3 đến lớp 11.', 'invalid_grade');
      if (!name || name.length > 20 || gradeOfName(name) !== grade) return fail(400, `Tên lớp cần bắt đầu bằng số khối, ví dụ ${grade}A1 cho khối ${grade}.`, 'invalid_class_name');
      if (text(body.teacher_name).length > 120) return fail(400, 'Tên giáo viên phụ trách tối đa 120 ký tự.', 'invalid_teacher_name');
      if (action === 'update') {
        const item = school.classes.find((c) => c.id === text(body.class_id));
        if (!item) return fail(404, 'Không tìm thấy lớp này trong trường.', 'class_not_found');
        if (duplicate(item.id)) return fail(409, `Trường đã có lớp ${name}, bạn hãy chọn tên khác.`, 'class_exists');
        Object.assign(item, { grade, name, teacher_name: text(body.teacher_name) });
        audit('school_class_update', school.id, { name }); D.save(); return D.ok({ class: item });
      }
      if (duplicate(null)) return fail(409, `Trường đã có lớp ${name}, bạn hãy chọn tên khác.`, 'class_exists');
      const item = { id: D.uid('class'), grade, name, teacher_name: text(body.teacher_name) };
      school.classes.push(item); audit('school_class_add', school.id, { name }); D.save();
      return D.ok({ class: item }, 201);
    }
    if (route === '/api/admin/school-import' && method === 'POST') {
      const school = getSchool(text(body.school_id));
      const accounts = window.ICanPortalAccounts;
      const rowsIn = Array.isArray(body.rows) ? body.rows : [];
      if (!rowsIn.length) return fail(400, 'Tệp chưa có dòng dữ liệu nào, bạn hãy kiểm tra lại tệp rồi tải lên.', 'empty_import');
      if (rowsIn.length > 500) return fail(400, 'Mỗi lần tải lên tối đa 500 dòng, bạn hãy chia nhỏ tệp rồi tải lại.', 'import_too_large');
      const plan = planImport(school, rowsIn);
      const summary = { classes_new: plan.classes.filter((c) => c.action === 'create').length, classes_updated: plan.classes.filter((c) => c.action === 'update').length, accounts_new: plan.accounts.filter((a) => a.action === 'create').length, accounts_updated: plan.accounts.filter((a) => a.action === 'update').length };
      if (body.dry_run !== false) return D.ok({ dry_run: true, summary, classes: plan.classes, accounts: plan.accounts.map(({ previous, ...a }) => a), errors: plan.errors });
      if (plan.errors.length) return D.fail(400, `Tệp còn ${plan.errors.length} dòng chưa hợp lệ, bạn hãy sửa rồi tải lại để tạo.`, 'import_invalid', { errors: plan.errors });
      // All or nothing: a failure part-way restores the class list and the accounts exactly as they were.
      const snapshot = JSON.stringify({ classes: school.classes || [], accounts: db().portal_accounts || [] });
      const result = [];
      try {
        school.classes = Array.isArray(school.classes) ? school.classes : [];
        for (const item of plan.classes) {
          const found = school.classes.find((c) => accounts.classKey(c.name) === accounts.classKey(item.name));
          if (found) { if (item.teacher_name) found.teacher_name = item.teacher_name; }
          else school.classes.push({ id: D.uid('class'), grade: item.grade, name: item.name, teacher_name: item.teacher_name });
        }
        for (const person of plan.accounts) {
          if (person.action === 'create') {
            const made = accounts.create({ school_id: school.id, username: person.username, role: 'teacher', classes: person.classes, name: person.name || undefined });
            result.push({ username: person.username, name: made.account.name, classes: made.account.classes, action: 'create', password: made.password });
          } else {
            const merged = [...new Set([...person.previous, ...person.classes])];
            const made = accounts.update(school.id, person.username, { classes: merged });
            result.push({ username: person.username, name: made.account.name, classes: made.account.classes, action: 'update' });
          }
        }
      } catch (error) {
        const before = JSON.parse(snapshot); school.classes = before.classes; db().portal_accounts = before.accounts; D.save();
        throw error;
      }
      audit('school_import', school.id, { ...summary });
      D.save();
      return D.ok({ dry_run: false, summary, accounts: result }, 201);
    }
    if (route === '/api/admin/portal-accounts' && method === 'GET' && url.searchParams.get('all')) {
      const accounts = window.ICanPortalAccounts;
      const name = (id) => (id === HY_SCHOOL_ID ? 'THPT Chuyên Hưng Yên (minh họa)' : db().schools.find((x) => x.id === id)?.name || id);
      return D.ok({ accounts: accounts.listAll().map((a) => ({ ...a, school_name: name(a.school_id) })) });
    }
    if (route === '/api/admin/portal-accounts') {
      const accounts = window.ICanPortalAccounts;
      if (!accounts) return fail(500, 'Chưa tải được dịch vụ tài khoản cổng trường.', 'portal_unavailable');
      if (method === 'GET') {
        const schoolId = text(url.searchParams.get('school_id')); portalSchool(schoolId);
        return D.ok({ accounts: accounts.list(schoolId), classes: accounts.classes(schoolId) });
      }
      if (method === 'POST') {
        const schoolId = text(body.school_id); portalSchool(schoolId);
        const action = text(body.action) || 'create';
        let outcome;
        if (action === 'create') outcome = accounts.create({ school_id: schoolId, username: body.username, role: text(body.role) === 'school' ? 'school' : 'teacher', classes: body.classes ?? body.class_name, grade: body.grade, name: body.name });
        else if (action === 'reset') outcome = accounts.reset(schoolId, body.username);
        else if (action === 'revoke') outcome = accounts.revoke(schoolId, body.username);
        else if (action === 'update') outcome = accounts.update(schoolId, body.username, { classes: body.classes ?? body.class_name, name: body.name });
        else return fail(400, 'Thao tác chưa hợp lệ, bạn hãy chọn cấp mới, đặt lại mật khẩu, cập nhật lớp hoặc thu hồi tài khoản.', 'invalid_action');
        audit('portal_' + action, outcome.account.username, { school_id: schoolId, role: outcome.account.role, classes: outcome.account.classes });
        D.save();
        return D.ok({ username: outcome.account.username, account: outcome.account, ...(outcome.password ? { password: outcome.password } : {}) }, action === 'create' ? 201 : 200);
      }
    }
    if (route === '/api/admin/audit' && method === 'GET') return D.ok({ events: db().audit.slice().sort((a, b) => Number(new Date(b.at)) - Number(new Date(a.at))).slice(0, 200) });
    return undefined;
  };
})();
