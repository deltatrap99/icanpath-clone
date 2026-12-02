/* Portal accounts for schools and teachers, shared by the GE console and the school portal.
   This is a browser-local demo store. Passwords are salted hashes that never leave this module, a new
   password is returned exactly once when an account is created or reset. A hash in localStorage is
   not real security, so a production system must verify passwords on the server. */
(() => {
  'use strict';
  const USERNAME = /^[a-z0-9][a-z0-9._-]{2,63}$/;
  const memory = [];
  const seeds = [];
  let classProvider = () => [];
  const classAdders = [];
  const fail = (message, code, status = 400, details = {}) => { throw Object.assign(new Error(message), { code, status, data: { error: code, message, ...details } }); };
  // cyrb53, a small non-cryptographic hash that is enough to keep demo passwords out of storage and the page.
  function hash(text) {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ code, 2654435761); h2 = Math.imul(h2 ^ code, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 'h1:' + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
  }
  const passwordHash = (username, password) => hash('ican-portal:' + username + ':' + password);
  function generatePassword() {
    const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = new Uint8Array(12);
    if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
    else bytes.forEach((_, index) => { bytes[index] = Math.floor(Math.random() * 256); });
    const raw = Array.from(bytes, byte => chars[byte % chars.length]).join('');
    return raw.slice(0, 4) + '-' + raw.slice(4, 8) + '-' + raw.slice(8);
  }
  const fold = value => String(value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  // 6A1, 6a1 and " 6 a1 " are one class. Punctuation and spacing never separate two classes.
  const classKey = value => fold(value).replace(/[^a-z0-9]/g, '');
  const gradeOf = className => { const match = /^\s*(\d{1,2})/.exec(String(className)); return match ? Number(match[1]) : null; };
  function store() {
    const demo = globalThis.window?.ICanDemo || globalThis.ICanDemo;
    if (demo?.db) { if (!Array.isArray(demo.db.portal_accounts)) demo.db.portal_accounts = []; return demo.db.portal_accounts; }
    return memory;
  }
  function persist() { const demo = globalThis.window?.ICanDemo || globalThis.ICanDemo; if (demo?.save) demo.save(); }
  function ensure() {
    const records = store();
    for (const seed of seeds) if (!records.some(record => record.username === seed.username)) records.push({ ...seed, active: true, created_at: 0, updated_at: 0 });
    return records;
  }
  const publicView = record => ({ school_id: record.school_id, username: record.username, name: record.name, role: record.role, classes: [...(record.classes || [])], grades: [...(record.grades || [])], active: record.active !== false, created_at: record.created_at, updated_at: record.updated_at });
  function classesOf(schoolId) {
    const list = classProvider(schoolId) || [];
    const seen = new Map();
    for (const name of list) if (!seen.has(classKey(name))) seen.set(classKey(name), name);
    return [...seen.values()].sort((a, b) => (gradeOf(a) || 0) - (gradeOf(b) || 0) || String(a).localeCompare(String(b), 'vi', { numeric: true }));
  }
  // A class typed by hand: spacing is tidied and the name has to start with its grade, for example 10A1 or 10 Toán 1.
  const CLASS_NAME = /^(\d{1,2})[\p{L}\d .\-_/]*$/u;
  function tidyClassName(value) {
    const name = String(value ?? '').replace(/\s+/g, ' ').trim();
    const match = CLASS_NAME.exec(name);
    const grade = match ? Number(match[1]) : null;
    if (!match || name.length > 20 || grade < 3 || grade > 12) fail(`Tên lớp ${name || '(để trống)'} cần bắt đầu bằng số khối từ 3 đến 12 và dài tối đa 20 ký tự, ví dụ 10A1 hoặc 10 Toán 1.`, 'invalid_class_name', 400, { name });
    return name;
  }
  // Accepts an array or text separated by commas, semicolons or line breaks, then returns the school's own spelling of each class.
  // Case, accents and spacing never make a second class. With allowNew, a class the school does not have yet is added to its list.
  function resolveClasses(schoolId, input, { allowNew = false } = {}) {
    const wanted = (Array.isArray(input) ? input : String(input ?? '').split(/[,;\n]/)).map(value => String(value).trim()).filter(Boolean);
    const known = classesOf(schoolId);
    const resolved = [], unknown = [];
    for (const value of wanted) {
      const match = known.find(name => classKey(name) === classKey(value));
      if (!match) unknown.push(value); else if (!resolved.includes(match)) resolved.push(match);
    }
    if (unknown.length && !allowNew) fail(`Trường chưa có lớp ${unknown.join(', ')}. Các lớp hiện có là ${known.join(', ') || 'chưa có lớp nào'}, vui lòng chọn lại cho đúng tên lớp.`, 'unknown_class', 400, { unknown, known });
    if (unknown.length) {
      const fresh = new Map();
      for (const value of unknown) { const name = tidyClassName(value); if (!fresh.has(classKey(name))) fresh.set(classKey(name), name); }
      if (!classAdders.some(add => add(schoolId, [...fresh.values()]) === true)) fail('Chưa thêm được lớp mới vào danh sách của trường, thầy cô vui lòng chọn trong các lớp đã có.', 'class_not_added', 400, { unknown });
      const now = classesOf(schoolId);
      for (const [key] of fresh) { const added = now.find(name => classKey(name) === key); if (added && !resolved.includes(added)) resolved.push(added); }
      return now.filter(name => resolved.includes(name));
    }
    return known.filter(name => resolved.includes(name));
  }
  function get(username) { return ensure().find(record => record.username === String(username ?? '').trim().toLowerCase()) || null; }
  function verify(username, password) {
    const record = get(username);
    return record && record.active !== false && record.pass_hash === passwordHash(record.username, String(password ?? '')) ? record : null;
  }
  function list(schoolId) { return ensure().filter(record => record.school_id === schoolId).map(publicView); }
  const listAll = () => ensure().map(publicView);
  function create({ school_id, username, role = 'teacher', classes, grade, name, allowNewClasses = false }) {
    const login = String(username ?? '').trim().toLowerCase();
    if (!USERNAME.test(login)) fail('Tên đăng nhập cần có từ 3 đến 64 ký tự, gồm chữ thường, số, dấu chấm, gạch dưới hoặc gạch ngang.', 'invalid_username');
    if (!['school', 'teacher'].includes(role)) fail('Phạm vi tài khoản chỉ có thể là nhà trường hoặc giáo viên.', 'invalid_role');
    if (get(login)) fail('Tên đăng nhập này đã được sử dụng, vui lòng chọn tên khác.', 'account_exists', 409);
    let assigned = [], grades = [];
    if (role === 'teacher') {
      const known = classesOf(school_id);
      if (grade !== undefined && grade !== null && grade !== '') {
        const wholeGrade = known.filter(item => gradeOf(item) === Number(grade));
        if (!wholeGrade.length) fail(`Trường chưa có lớp nào thuộc khối ${grade}, vui lòng chọn lại khối.`, 'unknown_grade');
        grades = [Number(grade)];
        assigned = wholeGrade;
      }
      const picked = classes === undefined || (Array.isArray(classes) && !classes.length) || classes === '' ? [] : resolveClasses(school_id, classes, { allowNew: allowNewClasses });
      assigned = [...new Set([...assigned, ...picked])];
      if (!assigned.length) fail('Vui lòng chọn ít nhất một lớp hoặc một khối cho giáo viên.', 'classes_required');
    }
    const password = generatePassword();
    const now = Date.now();
    const record = { school_id, username: login, name: String(name || '').trim() || (role === 'school' ? 'Tài khoản nhà trường' : 'Giáo viên ' + login), role, classes: assigned, grades, pass_hash: passwordHash(login, password), active: true, created_at: now, updated_at: now };
    store().push(record); persist();
    return { account: publicView(record), password };
  }
  function find(schoolId, username) {
    const record = get(username);
    if (!record || record.school_id !== schoolId || record.active === false) fail('Không tìm thấy tài khoản này trong trường đã chọn.', 'account_not_found', 404);
    return record;
  }
  function reset(schoolId, username) {
    const record = find(schoolId, username);
    const password = generatePassword();
    record.pass_hash = passwordHash(record.username, password); record.updated_at = Date.now(); persist();
    return { account: publicView(record), password };
  }
  function revoke(schoolId, username) {
    const record = find(schoolId, username);
    record.active = false; record.updated_at = Date.now(); persist();
    return { account: publicView(record) };
  }
  // Edits the display name and, for a teacher, the classes in charge. Either part may be left out to keep it as it is.
  function update(schoolId, username, { classes, name, allowNewClasses = false } = {}) {
    const record = find(schoolId, username);
    if (name !== undefined) {
      const clean = String(name).trim();
      if (clean.length < 2 || clean.length > 80) fail('Tên hiển thị cần từ 2 đến 80 ký tự.', 'invalid_name');
      record.name = clean;
    }
    if (classes !== undefined) {
      if (record.role !== 'teacher') fail('Chỉ tài khoản giáo viên mới có danh sách lớp phụ trách.', 'invalid_role');
      const assigned = resolveClasses(schoolId, classes, { allowNew: allowNewClasses });
      if (!assigned.length) fail('Vui lòng chọn ít nhất một lớp cho giáo viên.', 'classes_required');
      record.classes = assigned; record.grades = [];
    }
    record.updated_at = Date.now(); persist();
    return { account: publicView(record) };
  }
  function register({ seeds: seedList = [], classes, addClasses } = {}) {
    if (addClasses) classAdders.push(addClasses);
    for (const seed of seedList) if (!seeds.some(item => item.username === seed.username)) seeds.push(seed);
    if (classes) { const previous = classProvider; classProvider = schoolId => { const own = classes(schoolId); return own && own.length ? own : previous(schoolId); }; }
  }
  window.ICanPortalAccounts = { hash: passwordHash, register, get, verify, list, listAll, create, reset, revoke, update, classes: classesOf, classKey, gradeOf, resolveClasses };
})();
