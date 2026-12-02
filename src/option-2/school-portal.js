/* The school portal is isolated from the GE console and public aggregate report links. */
(() => {
  'use strict';
  const service = () => window.ICanSchoolService;
  function href({ grade = '', class_name = '', skill = 'overall', focus = '', error = '', student = '', search = '', page = 1, view = '', id = '' } = {}) {
    if (view === 'teachers') return '#/school-portal?view=teachers';
    if (view === 'campaigns') return '#/school-portal?view=campaigns';
    if (view === 'campaign') return '#/school-portal?view=campaign&id=' + encodeURIComponent(id);
    const query = new URLSearchParams();
    if (grade) query.set('grade', grade);
    if (class_name) query.set('class', class_name);
    if (skill !== 'overall') query.set('skill', skill);
    if (error) query.set('error', error);
    if (student) query.set('student', student);
    if (error && search) query.set('search', search);
    if (error && Number.isInteger(Number(page)) && Number(page) > 1) query.set('page', String(page));
    if (['skills', 'error', 'rankings'].includes(focus)) query.set('focus', focus);
    return '#/school-portal' + (query.size ? '?' + query.toString() : '');
  }
  function login(h, mount, onRoute) {
    const error = h('p', { class: 'school-login-error', role: 'alert', id: 'school-login-error', hidden: true });
    const username = h('input', { id: 'school-login-username', type: 'text', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', required: true, placeholder: 'Nhập tên đăng nhập', 'aria-describedby': 'school-login-help school-login-error' });
    const password = h('input', { id: 'school-login-password', type: 'password', autocomplete: 'current-password', required: true, placeholder: 'Nhập mật khẩu', 'aria-describedby': 'school-login-error' });
    const submit = event => {
      event.preventDefault();
      let viewer;
      try {
        viewer = service().login(username.value, password.value);
      } catch (cause) {
        error.hidden = false;
        error.textContent = cause.code === 'invalid_credentials' ? cause.message : 'Trình duyệt chưa lưu được phiên đăng nhập, thầy cô vui lòng kiểm tra quyền lưu dữ liệu rồi thử lại.';
        username.setAttribute('aria-invalid', 'true');
        password.setAttribute('aria-invalid', 'true');
        username.focus();
        return;
      }
      const next = viewer.role === 'teacher' ? href({ class_name: viewer.class_name || '' }) : location.hash;
      if (location.hash === next) onRoute();
      else location.replace(next);
    };
    mount(h('div', { class: 'school-portal school-login-layout' },
      h('section', { class: 'school-login-story', 'aria-labelledby': 'school-login-title' }, h('span', { class: 'identity-kicker' }, 'KHÔNG GIAN DÀNH CHO NHÀ TRƯỜNG'), h('h1', { id: 'school-login-title' }, 'Hiểu từng lớp học,', h('br'), 'đồng hành với từng em.'), h('p', {}, 'Nhà trường theo dõi kết quả theo khối và lớp. Giáo viên xem báo cáo của lớp mình phụ trách để chọn cách hỗ trợ phù hợp cho học sinh.'),
        h('div', { class: 'school-login-visual' }, window.ICanPeri.figure(h, 'wave', { class: 'school-login-peri', decorative: true }), h('div', { class: 'school-login-preview' }, window.ICanIdentity.icon('chart', 24), h('strong', {}, 'Một bức tranh, nhiều góc nhìn'), h('span', {}, 'Toàn trường, khối học, lớp học'))),
        h('p', { class: 'school-login-note' }, 'Khi hiểu rõ điểm khởi đầu, nhà trường có thêm cơ sở để cùng học sinh lựa chọn bước học phù hợp.')),
      h('section', { class: 'school-panel school-login-form-panel', 'aria-labelledby': 'school-signin-title' }, h('span', { class: 'school-school-icon' }, window.ICanIdentity.icon('school', 29)), h('h2', { id: 'school-signin-title' }, 'Đăng nhập'), h('p', { id: 'school-login-help' }, 'Thầy cô có thể dùng tài khoản nhà trường hoặc tài khoản giáo viên được cấp.'),
        h('form', { onsubmit: submit }, h('label', { for: username.id }, 'Tên đăng nhập'), username, h('label', { for: password.id }, 'Mật khẩu'), password, error, h('button', { type: 'submit', class: 'school-login-submit' }, 'Đăng nhập', window.ICanIdentity.icon('arrow', 20))),
        h('p', { class: 'school-login-note' }, 'Nếu cần hỗ trợ đăng nhập, thầy cô vui lòng liên hệ người phụ trách ICANPath.'))));
  }
  // The sections of the school area as labelled cards, so each one says what it opens. current is report, campaigns or teachers.
  function portalNav(h, viewer, current, { scope = {}, onSkills } = {}) {
    const teacher = viewer.role === 'teacher';
    const items = [
      { key: 'report', icon: 'chart', title: teacher ? 'Báo cáo lớp' : 'Báo cáo toàn trường', text: teacher ? 'Điểm và trình độ của các lớp phụ trách' : 'Điểm, trình độ theo khối và lớp', href: href(teacher ? { class_name: viewer.class_name || '' } : {}) },
      { key: 'skills', icon: 'puzzle', title: 'Phân tích từng kỹ năng', text: 'Nghe, Đọc, Nói, Viết và lỗi thường gặp', href: href({ ...scope, focus: 'skills' }), onclick: onSkills },
      { key: 'campaigns', icon: 'calendar', title: 'Đợt kiểm tra', text: 'Mã tham gia, danh sách học sinh và link kết quả', href: href({ view: 'campaigns' }) },
      teacher ? null : { key: 'teachers', icon: 'user', title: 'Tài khoản giáo viên', text: 'Cấp tài khoản, sửa lớp, đặt lại mật khẩu', href: href({ view: 'teachers' }) },
    ].filter(Boolean);
    return h('nav', { class: 'school-nav noprint', 'aria-label': 'Các mục của khu vực nhà trường' }, items.map(item => {
      const here = item.key === current;
      return h('a', { class: 'school-nav-card' + (here ? ' current' : ''), href: item.href, onclick: item.onclick, 'aria-current': here ? 'page' : null },
        h('span', { class: 'school-nav-icon' }, window.ICanIdentity.icon(item.icon, 22)),
        h('span', { class: 'school-nav-text' }, h('b', {}, item.title), h('small', {}, item.text)));
    }));
  }
  function accountActions(h, label, logout) {
    return h('div', { class: 'school-dashboard-account' },
      h('span', { class: 'school-data-badge' }, label),
      h('button', { type: 'button', class: 'btn2', onclick: logout }, 'Đăng xuất'));
  }
  // A password is shown once, right after an account is created or reset, and is never kept in the page afterwards.
  let credentialNotice = null;
  function inlineConfirm(h, label, question, confirmLabel, onConfirm, danger) {
    const slot = h('span', { class: 'school-inline-confirm' });
    const reset = () => slot.replaceChildren(h('button', { type: 'button', class: 'btn2 small', onclick: ask }, label));
    const ask = () => slot.replaceChildren(
      h('span', { class: 'school-inline-question', role: 'group', 'aria-label': question }, question),
      h('button', { type: 'button', class: (danger ? 'btn-bad' : 'btn') + ' small', onclick: onConfirm }, confirmLabel),
      h('button', { type: 'button', class: 'btn2 small', onclick: reset }, 'Hủy'));
    reset();
    return slot;
  }
  function classChoices(h, classes, selected, idPrefix) {
    return h('div', { class: 'school-class-choices', role: 'group', 'aria-label': 'Chọn các lớp phụ trách' }, classes.map((name, index) => {
      const id = idPrefix + '-' + index;
      return h('label', { class: 'school-class-choice', for: id }, h('input', { type: 'checkbox', id, value: name, checked: selected.includes(name) }), h('span', {}, name));
    }));
  }
  // Classes can also be typed, separated by commas. 10 Toán 1, 10 toan 1 and 10TOAN1 are the same class, and a name the school does not have yet is added.
  function classTyping(h, id) {
    const input = h('input', { type: 'text', id, class: 'school-class-typing', autocomplete: 'off', spellcheck: 'false', placeholder: 'Ví dụ: 10A1, 10A2 hoặc 10 Toán 1' });
    const node = h('div', { class: 'school-class-typing-field' },
      h('label', { for: id }, 'Hoặc nhập tên lớp'),
      input,
      h('p', { class: 'small' }, 'Thầy cô ngăn cách các lớp bằng dấu phẩy. Tên lớp không phân biệt chữ hoa, chữ thường và dấu, nên 10 Toán 1 và 10 toan 1 là cùng một lớp. Lớp chưa có trong danh sách sẽ được thêm mới.'));
    return { node, typed: () => input.value.split(/[,;\n]/).map(value => value.trim()).filter(Boolean) };
  }
  const pickedClasses = box => [...box.querySelectorAll('input[type=checkbox]')].filter(input => input.checked).map(input => input.value);
  // Campaigns with their join codes. A school account sees all of them, a teacher sees those that include an assigned class.
  const DATE = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '')); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };
  const WINDOW = { open: ['Đang mở', 'ok'], upcoming: ['Chưa bắt đầu', 'warn'], ended: ['Đã kết thúc', 'gray'], closed: ['Đã đóng', 'gray'] };
  const period = item => item.start_date === item.end_date ? DATE(item.start_date) : `${DATE(item.start_date)} đến ${DATE(item.end_date)}`;
  const joinLink = code => new URL('#/join/' + code, location.href).href;
  const resultUrl = token => new URL('#/r/' + token, location.href).href;
  const reportUrl = token => new URL('#/school/' + token, location.href).href;
  function copier(h, note) {
    return async (value, label) => {
      try { await navigator.clipboard.writeText(value); note.textContent = `Đã sao chép ${label}.`; }
      catch { note.textContent = `Thầy cô vui lòng chọn và sao chép ${label}: ${value}`; }
      note.hidden = false;
    };
  }
  function saveCsv(name, table) {
    const cell = value => '"' + String(value ?? '').replace(/^[=+@-]/, "'$&").replace(/"/g, '""') + '"';
    const url = URL.createObjectURL(new Blob(['\uFEFF' + table.map(line => line.map(cell).join(',')).join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function renderCampaigns(h, mount, viewer, logout) {
    const teacher = viewer.role === 'teacher';
    const list = service().campaigns();
    const note = h('p', { class: 'school-teacher-message', role: 'status', 'aria-live': 'polite', hidden: true });
    const copy = copier(h, note);
    const rows = list.map(item => {
      const [label, tone] = WINDOW[item.window] || WINDOW.closed;
      const open = href({ view: 'campaign', id: item.id });
      const row = h('tr', { class: 'school-campaign-row' },
        h('td', { 'data-label': 'Đợt kiểm tra' }, h('a', { href: open }, h('b', {}, item.name || 'Đợt đánh giá năng lực')), h('div', { class: 'small' }, period(item))),
        h('td', { 'data-label': 'Lớp tham gia' }, item.classes.length ? item.classes.join(', ') : 'Khối ' + item.grades.join(', ')),
        h('td', { 'data-label': 'Giáo viên' }, item.teacher || 'Chưa gắn giáo viên'),
        h('td', { 'data-label': 'Mã tham gia' }, h('code', { class: 'school-join-code' }, item.join_code),
          h('div', { class: 'school-teacher-actions' }, h('button', { type: 'button', class: 'btn2', onclick: () => copy(item.join_code, 'mã tham gia') }, 'Sao chép mã'), h('button', { type: 'button', class: 'btn2', onclick: () => copy(joinLink(item.join_code), 'đường dẫn vào làm bài') }, 'Sao chép link'))),
        h('td', { 'data-label': 'Học sinh' }, `${item.completed} / ${item.students} đã hoàn thành`),
        h('td', { 'data-label': 'Trạng thái' }, h('span', { class: 'badge ' + tone }, label)),
        h('td', { 'data-label': 'Chi tiết' }, h('a', { class: 'btn btn2', href: open }, 'Chi tiết')));
      row.addEventListener('click', event => { if (!event.target.closest('a,button')) location.hash = open; });
      return row;
    });
    mount(h('div', { class: 'school-portal school-teacher-directory' },
      h('header', { class: 'school-dashboard-header' },
        h('div', {}, h('span', { class: 'identity-kicker' }, teacher ? 'KHÔNG GIAN GIÁO VIÊN' : 'KHÔNG GIAN NHÀ TRƯỜNG'), h('h1', {}, 'Đợt kiểm tra'), h('p', {}, viewer.school.name)),
        accountActions(h, teacher ? viewer.name + ' (' + viewer.account + ')' : 'Quyền nhà trường', logout)),
      portalNav(h, viewer, 'campaigns'),
      h('section', { class: 'school-panel', 'aria-labelledby': 'school-campaigns-title' },
        h('div', { class: 'school-panel-heading' }, h('h2', { id: 'school-campaigns-title' }, teacher ? 'Các đợt kiểm tra của lớp phụ trách' : 'Các đợt kiểm tra của trường'), h('p', {}, 'Thầy cô gửi mã tham gia hoặc đường dẫn cho học sinh của các lớp trong đợt, và chọn một đợt để xem danh sách học sinh. Học sinh chỉ vào được trong thời gian của đợt, và chỉ chọn được các lớp tham gia đợt đó.')),
        note,
        rows.length ? h('table', { class: 'school-teacher-table', 'aria-labelledby': 'school-campaigns-title' },
          h('thead', {}, h('tr', {}, ['Đợt kiểm tra', 'Lớp tham gia', 'Giáo viên', 'Mã tham gia', 'Học sinh', 'Trạng thái', ''].map(label => h('th', { scope: 'col' }, label)))),
          h('tbody', {}, rows)) : h('p', {}, teacher ? 'Chưa có đợt kiểm tra nào gồm lớp thầy cô phụ trách, thầy cô vui lòng liên hệ nhà trường hoặc người phụ trách ICANPath.' : 'Trường chưa có đợt kiểm tra nào, thầy cô vui lòng liên hệ người phụ trách ICANPath để tạo đợt cho trường.'))));
  }
  // One campaign: join code, public report links and the students of the scope with search, filters and result links.
  function renderCampaign(h, mount, viewer, logout, id) {
    const teacher = viewer.role === 'teacher';
    const detail = service().campaign(id), item = detail.campaign;
    const note = h('p', { class: 'school-teacher-message', role: 'status', 'aria-live': 'polite', hidden: true });
    const copy = copier(h, note);
    const state = { q: '', status: '', class_name: '' };
    const count = h('p', { class: 'small', id: 'student-count', 'aria-live': 'polite' }), box = h('div');
    const [label, tone] = WINDOW[item.window] || WINDOW.closed;
    const linkOf = async student => resultUrl(await service().resultLink(student.session_id));
    const copyOne = async button => {
      try { await copy(await linkOf(button.student), 'link kết quả của ' + button.student.full_name); } catch (error) { note.textContent = error.message; note.hidden = false; }
    };
    const visible = () => window.ICanStudentFilter.filter(detail.students, state);
    const draw = () => {
      const list = visible();
      count.textContent = window.ICanStudentFilter.active(state) ? `Hiển thị ${list.length} / ${detail.students.length} học sinh` : `${detail.students.length} học sinh`;
      if (!list.length) return box.replaceChildren(h('p', {}, detail.students.length ? 'Không có học sinh nào khớp bộ lọc, thầy cô hãy đổi từ khóa hoặc bấm Xóa bộ lọc.' : 'Đợt này chưa có học sinh nào tham gia, thầy cô hãy gửi mã tham gia hoặc đường dẫn cho học sinh.'));
      box.replaceChildren(h('table', { class: 'school-teacher-table school-student-list', 'aria-label': 'Danh sách học sinh' },
        h('thead', {}, h('tr', {}, ['Họ tên', 'Lớp', 'SĐT phụ huynh', 'Trạng thái', 'Trình độ', 'Link kết quả'].map(text => h('th', { scope: 'col' }, text)))),
        h('tbody', {}, list.map(student => h('tr', {},
          h('td', { 'data-label': 'Họ tên' }, h('b', {}, student.full_name)),
          h('td', { 'data-label': 'Lớp' }, student.class_name || 'Chưa có lớp'),
          h('td', { 'data-label': 'SĐT phụ huynh' }, student.phone || 'Chưa có'),
          h('td', { 'data-label': 'Trạng thái' }, student.status === 'completed' ? h('span', { class: 'badge ok' }, 'Hoàn thành') : h('span', { class: 'badge warn' }, 'Đang làm bài')),
          h('td', { 'data-label': 'Trình độ' }, student.cefr || 'Chưa có'),
          h('td', { 'data-label': 'Link kết quả' }, student.status === 'completed' ? Object.assign(h('button', { type: 'button', class: 'btn2', onclick: event => copyOne(event.currentTarget) }, 'Sao chép link'), { student }) : 'Chưa có kết quả'))))));
    };
    // Result links of the students in the current filter. Only students who finished have one.
    const exportLinks = async (asFile) => {
      const done = visible().filter(student => student.status === 'completed');
      if (!done.length) { note.textContent = 'Chưa có học sinh hoàn thành nào trong danh sách đang lọc để lấy link.'; note.hidden = false; return; }
      try {
        const links = [];
        for (const student of done) links.push([student.full_name, student.class_name, await linkOf(student)]);
        if (asFile) { saveCsv(`link-ket-qua-${item.join_code}.csv`, [['Họ tên', 'Lớp', 'Link kết quả'], ...links]); note.textContent = `Đã tạo file gồm ${links.length} link kết quả.`; note.hidden = false; }
        else await copy(links.map(([name, group, url]) => `${name}${group ? ', ' + group : ''}: ${url}`).join('\n'), `${links.length} link kết quả`);
      } catch (error) { note.textContent = error.message; note.hidden = false; }
    };
    const links = service().publicLinks();
    const publicRows = [...(links.school ? [['Cả trường', links.school]] : []), ...links.classes.map(entry => ['Lớp ' + entry.class_name, entry.token])];
    const filterBar = window.ICanStudentFilter.bar(h, { classes: detail.classes, state, onChange: draw });
    draw();
    mount(h('div', { class: 'school-portal school-teacher-directory school-campaign-detail' },
      h('header', { class: 'school-dashboard-header' },
        h('div', {}, h('span', { class: 'identity-kicker' }, teacher ? 'KHÔNG GIAN GIÁO VIÊN' : 'KHÔNG GIAN NHÀ TRƯỜNG'), h('h1', {}, item.name || 'Đợt đánh giá năng lực'), h('p', {}, `${viewer.school.name}, ${period(item)}`)),
        accountActions(h, teacher ? viewer.name + ' (' + viewer.account + ')' : 'Quyền nhà trường', logout)),
      portalNav(h, viewer, 'campaigns'),
      h('div', { class: 'school-directory-back' }, h('a', { href: href({ view: 'campaigns' }) }, 'Về danh sách đợt kiểm tra')),
      h('section', { class: 'school-panel', 'aria-label': 'Thông tin đợt kiểm tra' },
        h('div', { class: 'school-campaign-meta' },
          h('div', {}, h('span', { class: 'small' }, 'Mã tham gia'), h('code', { class: 'school-join-code' }, item.join_code)),
          h('div', {}, h('span', { class: 'small' }, 'Lớp tham gia'), h('b', {}, item.classes.length ? item.classes.join(', ') : 'Khối ' + item.grades.join(', '))),
          h('div', {}, h('span', { class: 'small' }, 'Giáo viên'), h('b', {}, item.teacher || 'Chưa gắn giáo viên')),
          h('div', {}, h('span', { class: 'small' }, 'Trạng thái'), h('span', { class: 'badge ' + tone }, label))),
        h('div', { class: 'school-teacher-actions' }, h('button', { type: 'button', class: 'btn2', onclick: () => copy(item.join_code, 'mã tham gia') }, 'Sao chép mã'), h('button', { type: 'button', class: 'btn2', onclick: () => copy(joinLink(item.join_code), 'đường dẫn vào làm bài') }, 'Sao chép link vào làm bài'))),
      h('section', { class: 'school-panel', 'aria-labelledby': 'school-public-title' },
        h('div', { class: 'school-panel-heading' }, h('h2', { id: 'school-public-title' }, 'Link báo cáo công khai'), h('p', {}, 'Ai có link đều xem được báo cáo tổng hợp của trường hoặc của lớp, không có họ tên học sinh. Link được tạo một lần và giữ nguyên mỗi khi thầy cô lấy lại.')),
        h('ul', { class: 'school-public-links' }, publicRows.map(([name, token]) => h('li', {}, h('b', {}, name), h('button', { type: 'button', class: 'btn2', onclick: () => copy(reportUrl(token), 'link báo cáo ' + name.toLowerCase()) }, 'Sao chép link'), h('a', { class: 'small', href: reportUrl(token), target: '_blank', rel: 'noopener' }, 'Mở thử'))))),
      h('section', { class: 'school-panel', 'aria-labelledby': 'school-students-title' },
        h('div', { class: 'school-panel-heading' }, h('h2', { id: 'school-students-title' }, 'Danh sách học sinh'), h('p', {}, teacher ? 'Danh sách gồm học sinh của các lớp thầy cô phụ trách.' : 'Danh sách gồm học sinh của mọi lớp tham gia đợt.')),
        filterBar, count,
        h('div', { class: 'school-teacher-actions' },
          h('button', { type: 'button', class: 'btn2', id: 'export-copy', onclick: () => exportLinks(false) }, 'Sao chép link kết quả đang lọc'),
          h('button', { type: 'button', class: 'btn2', id: 'export-csv', onclick: () => exportLinks(true) }, 'Tải danh sách link (CSV)')),
        note, box)));
  }
  function renderTeachers(h, mount, viewer, logout, onRoute) {
    const service_ = service();
    const classes = service_.schoolClasses();
    const message = h('p', { class: 'school-teacher-message', role: 'alert', hidden: true });
    const formMessage = h('p', { class: 'school-teacher-message', role: 'alert', hidden: true });
    // Errors of the account list show above the table, errors of the new account form show inside the form.
    const run = (action, target = message) => {
      message.hidden = true; formMessage.hidden = true;
      try { const outcome = action(); if (outcome?.password) credentialNotice = { username: outcome.account.username, password: outcome.password }; onRoute(); }
      catch (cause) { target.hidden = false; target.textContent = cause.message; target.scrollIntoView({ block: 'nearest' }); }
    };
    // The new login is shown once. One button copies the user name, the password and the sign-in page together.
    const loginPage = new URL('#/school-portal', location.href).href;
    const credentialText = () => `Tên đăng nhập: ${credentialNotice.username}\nMật khẩu: ${credentialNotice.password}\nTrang đăng nhập: ${loginPage}`;
    const copied = h('p', { class: 'school-credential-copied', role: 'status', 'aria-live': 'polite', hidden: true });
    const copyCredentials = async () => {
      try { await navigator.clipboard.writeText(credentialText()); copied.textContent = `Đã sao chép tên đăng nhập và mật khẩu của ${credentialNotice.username}, thầy cô có thể dán vào tin nhắn gửi giáo viên.`; }
      catch { const range = document.createRange(); range.selectNodeContents(document.querySelector('.school-credential-fields')); getSelection().removeAllRanges(); getSelection().addRange(range); copied.textContent = 'Trình duyệt chưa cho sao chép tự động, thầy cô hãy nhấn Ctrl+C (hoặc Cmd+C trên máy Mac) để sao chép phần đang được chọn.'; }
      copied.hidden = false;
    };
    const field = (label, value, extra) => h('div', { class: 'school-credential-field' }, h('span', { class: 'school-credential-label' }, label), h('code', { class: extra || '' }, value));
    const notice = credentialNotice ? h('section', { class: 'school-panel school-credential-notice', role: 'status', 'aria-labelledby': 'school-credential-title' },
      h('h2', { id: 'school-credential-title' }, `Đã cấp tài khoản ${credentialNotice.username}`),
      h('p', { class: 'school-credential-help' }, 'Mật khẩu chỉ hiện một lần vì hệ thống không lưu để xem lại, thầy cô hãy sao chép và gửi riêng cho giáo viên trước khi đóng thông báo này.'),
      h('div', { class: 'school-credential-fields' }, field('Tên đăng nhập', credentialNotice.username), field('Mật khẩu', credentialNotice.password, 'school-credential-password')),
      h('div', { class: 'school-credential-actions' },
        h('button', { type: 'button', class: 'btn', id: 'copy-credentials', onclick: copyCredentials }, 'Sao chép tên đăng nhập và mật khẩu'),
        h('button', { type: 'button', class: 'btn2', onclick: () => { credentialNotice = null; onRoute(); } }, 'Đã gửi cho giáo viên, đóng thông báo')),
      copied) : null;
    const rows = service_.teacherAccounts().map(teacher => {
      const editTyping = classTyping(h, 'edit-typing-' + teacher.username);
      const editor = h('div', { class: 'school-teacher-editor', hidden: true }, classChoices(h, classes, teacher.classes, 'edit-' + teacher.username), editTyping.node,
        h('button', { type: 'button', class: 'btn small', onclick: () => run(() => service_.updateTeacherClasses(teacher.username, [...pickedClasses(editor), ...editTyping.typed()])) }, 'Lưu lớp phụ trách'));
      return h('tr', {},
        h('th', { scope: 'row' }, h('code', {}, teacher.username)),
        h('td', {}, h('div', { class: 'school-teacher-classes' }, teacher.classes.map(name => h('a', { class: 'school-class-chip', href: href({ grade: Number(name.slice(0, 2)) || '', class_name: name }), 'aria-label': 'Xem báo cáo lớp ' + name }, name))), editor),
        h('td', {}, h('div', { class: 'school-teacher-actions' },
          h('button', { type: 'button', class: 'btn2 small', 'aria-expanded': 'false', onclick: event => { editor.hidden = !editor.hidden; event.target.setAttribute('aria-expanded', String(!editor.hidden)); } }, 'Sửa lớp'),
          inlineConfirm(h, 'Đặt lại mật khẩu', `Đặt lại mật khẩu của ${teacher.username}?`, 'Đặt lại', () => run(() => service_.resetTeacherPassword(teacher.username))),
          inlineConfirm(h, 'Thu hồi', `Thu hồi tài khoản ${teacher.username}?`, 'Thu hồi', () => run(() => service_.revokeTeacher(teacher.username)), true))));
    });
    const username = h('input', { id: 'school-new-teacher', type: 'text', autocapitalize: 'none', spellcheck: 'false', required: true, placeholder: 'Ví dụ: co.lan' });
    const picker = classChoices(h, classes, [], 'new-class');
    const typing = classTyping(h, 'school-new-teacher-classes');
    const form = h('form', { class: 'school-teacher-form', onsubmit: event => { event.preventDefault(); run(() => service_.createTeacher({ username: username.value, classes: [...pickedClasses(picker), ...typing.typed()] }), formMessage); } },
      h('h3', {}, 'Cấp tài khoản giáo viên mới'),
      h('p', {}, 'Một giáo viên có thể phụ trách nhiều lớp. Thầy cô hãy chọn hoặc nhập tất cả các lớp mà giáo viên cần xem.'),
      h('label', { for: username.id }, 'Tên đăng nhập'), username,
      h('span', { class: 'school-field-label' }, 'Lớp phụ trách'), picker, typing.node,
      formMessage,
      h('button', { type: 'submit', class: 'btn' }, 'Cấp tài khoản'));
    mount(h('div', { class: 'school-portal school-teacher-directory' },
      h('header', { class: 'school-dashboard-header' },
        h('div', {}, h('span', { class: 'identity-kicker' }, 'KHÔNG GIAN NHÀ TRƯỜNG'), h('h1', {}, 'Tài khoản giáo viên'), h('p', {}, viewer.school.name)),
        accountActions(h, 'Quyền nhà trường', logout)),
      portalNav(h, viewer, 'teachers'),
      notice,
      h('section', { class: 'school-panel', 'aria-labelledby': 'school-teacher-directory-title' },
        h('div', { class: 'school-panel-heading' }, h('h2', { id: 'school-teacher-directory-title' }, 'Tài khoản theo lớp'), h('p', {}, 'Mỗi giáo viên chỉ xem được các lớp được giao. Mật khẩu không được lưu để xem lại, thầy cô có thể đặt lại mật khẩu khi cần.')),
        message,
        rows.length ? h('table', { class: 'school-teacher-table', 'aria-labelledby': 'school-teacher-directory-title' },
          h('thead', {}, h('tr', {}, ['Tên đăng nhập', 'Lớp phụ trách', 'Thao tác'].map(label => h('th', { scope: 'col' }, label)))),
          h('tbody', {}, rows)) : h('p', {}, 'Trường chưa có tài khoản giáo viên nào, thầy cô có thể cấp tài khoản đầu tiên ở bên dưới.')),
      h('section', { class: 'school-panel', 'aria-label': 'Cấp tài khoản giáo viên' }, form)));
  }
  function filters(h, report, teacher, setScope, viewer) {
    const scope = report.scope;
    const skill = h('select', { id: 'school-skill', onchange: event => setScope({ skill: event.target.value }) },
      Object.entries(service().skills).map(([value, label]) => h('option', { value, selected: scope.skill === value }, value === 'overall' ? 'Trình độ tổng thể' : 'Kỹ năng ' + label.toLowerCase())));
    const skillField = h('div', {}, h('label', { for: skill.id }, 'Kết quả hiển thị'), skill);
    if (teacher) {
      const several = viewer.classes.length > 1;
      const classSelect = several ? h('select', { id: 'school-class', onchange: event => setScope({ class_name: event.target.value, grade: '' }) },
        h('option', { value: '' }, 'Tất cả lớp phụ trách'), viewer.classes.map(value => h('option', { value, selected: scope.class_name === value }, 'Lớp ' + value))) : null;
      return h('section', { class: 'school-filter-panel school-teacher-filter', 'aria-labelledby': 'school-class-results-title' },
        h('div', { class: 'school-teacher-results-heading' }, h('h2', { id: 'school-class-results-title' }, 'Tổng quan lớp học'),
          several ? h('p', {}, `Thầy cô đang phụ trách ${viewer.classes.length} lớp, gồm ${viewer.classes.join(', ')}.`) : null),
        several ? h('div', {}, h('label', { for: classSelect.id }, 'Lớp học'), classSelect) : null,
        skillField);
    }
    const grade = h('select', { id: 'school-grade', onchange: event => setScope({ grade: event.target.value, class_name: '' }) },
      h('option', { value: '' }, 'Tất cả khối'), report.grades.map(value => h('option', { value, selected: scope.grade === value }, 'Khối ' + value)));
    const classroom = h('select', { id: 'school-class', onchange: event => setScope({ class_name: event.target.value, grade: event.target.value ? event.target.value.slice(0, 2) : scope.grade }) },
      h('option', { value: '' }, 'Tất cả lớp'), report.classrooms.map(value => h('option', { value, selected: scope.class_name === value }, 'Lớp ' + value)));
    return h('section', { class: 'school-filter-panel', 'aria-label': 'Chọn phạm vi báo cáo' },
      h('div', {}, h('label', { for: grade.id }, 'Khối học'), grade),
      h('div', {}, h('label', { for: classroom.id }, 'Lớp học'), classroom),
      skillField, h('a', { class: 'btn btn2 school-reset', href: href() }, 'Về toàn trường'));
  }
  // Export of the report on screen, as a PDF through the print dialog or as one HTML file that opens on its own.
  function reportHtml(root, title) {
    const copy = root.cloneNode(true);
    copy.querySelectorAll('script,select,input,dialog,[role=dialog],.noprint,.school-dashboard-account,.school-filter-panel,.school-search-field,.school-pager,.school-export-bar').forEach(node => node.remove());
    // Chart columns and names are buttons on screen, in the file they stay as plain blocks with the same look.
    copy.querySelectorAll('button').forEach(button => { const block = document.createElement('div'); block.className = button.className; block.innerHTML = button.innerHTML; button.replaceWith(block); });
    copy.querySelectorAll('a').forEach(link => { const text = document.createElement('span'); text.innerHTML = link.innerHTML; link.replaceWith(text); });
    copy.querySelectorAll('[href],[onclick]').forEach(node => { node.removeAttribute('href'); node.removeAttribute('onclick'); });
    const css = [...document.styleSheets].map(sheet => { try { return [...sheet.cssRules].map(rule => rule.cssText).join('\n'); } catch { return ''; } }).join('\n');
    const escape = text => String(text).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
    return `<!doctype html>\n<html lang="vi" class="${escape(document.documentElement.className)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base href="${escape(location.origin + '/')}"><title>${escape(title)}</title><style>${css}\nbody{margin:0}main{max-width:1100px;margin:0 auto;padding:24px 16px}</style></head><body class="${escape(document.body.className)}"><main>${copy.outerHTML}</main></body></html>`;
  }
  function exportBar(h, scope, name) {
    const status = h('p', { class: 'small', role: 'status', 'aria-live': 'polite', hidden: true });
    const saveHtml = () => {
      const root = document.querySelector('.school-dashboard');
      if (!root) return;
      const stamp = new Date().toISOString().slice(0, 10);
      const url = URL.createObjectURL(new Blob([reportHtml(root, `${name}, ${scope.label}`)], { type: 'text/html;charset=utf-8' }));
      const link = document.createElement('a'); link.href = url; link.download = `bao-cao-${(scope.class_name || (scope.grade ? 'khoi-' + scope.grade : 'toan-truong')).toLowerCase()}-${stamp}.html`; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = 'Đã tạo file HTML của báo cáo, thầy cô có thể mở bằng trình duyệt hoặc gửi cho đồng nghiệp.'; status.hidden = false;
    };
    return h('section', { class: 'school-export-bar noprint', 'aria-label': 'Xuất báo cáo' },
      h('div', {}, h('b', {}, 'Xuất báo cáo'), h('p', { class: 'small' }, `Báo cáo được xuất theo phạm vi đang chọn, hiện là ${scope.label.toLowerCase()}.`)),
      h('div', { class: 'school-teacher-actions' },
        h('button', { type: 'button', class: 'btn2', id: 'export-pdf', onclick: () => window.print() }, 'Xuất PDF'),
        h('button', { type: 'button', class: 'btn2', id: 'export-html', onclick: saveHtml }, 'Tải file HTML')),
      status);
  }
  function render({ h, mount, query, onRoute, registerCleanup }) {
    const viewer = service().session();
    if (query.get('view') !== 'teachers') credentialNotice = null;
    if (!viewer) { credentialNotice = null; return login(h, mount, onRoute); }
    const teacher = viewer.role === 'teacher';
    const logout = () => { service().logout(); onRoute(); };
    const className = query.get('class') || '';
    const requestedScope = { grade: query.get('grade') || (className ? className.slice(0, 2) : ''), class_name: className, skill: query.get('skill') || 'overall' };
    const errorId = query.get('error') || '';
    let report, errorData;
    try {
      if (query.get('view') === 'teachers') return renderTeachers(h, mount, viewer, logout, onRoute);
      if (query.get('view') === 'campaigns') return renderCampaigns(h, mount, viewer, logout);
      if (query.get('view') === 'campaign') return renderCampaign(h, mount, viewer, logout, query.get('id') || '');
      if (query.get('student')) {
        mount(window.ICanSchoolStudentReport.render(h, service().studentReport(requestedScope, query.get('student'), errorId), query));
        const heading = document.querySelector('.school-personal-hero h1'); heading.setAttribute('tabindex', '-1'); heading.focus({ preventScroll: true });
        return;
      }
      errorData = errorId ? service().errorReport(requestedScope, errorId) : null;
      report = errorData?.report || service().report(requestedScope);
    }
    catch (cause) {
      return mount(h('div', { class: 'school-panel school-portal school-error' },
        h('h1', {}, 'Chưa mở được báo cáo theo lựa chọn này'), h('p', {}, cause.message),
        h('a', { class: 'btn', href: href({ class_name: viewer.class_name || '' }) }, teacher ? (viewer.classes.length === 1 ? 'Về báo cáo lớp ' + viewer.class_name : 'Về báo cáo các lớp phụ trách') : 'Xem lại toàn trường')));
    }
    const scope = report.scope;
    const setScope = update => { location.hash = href({ ...scope, ...update }); };
    const focusRoster = () => { const target = document.getElementById('school-error-students-title'); target.scrollIntoView({ block: 'start' }); target.focus({ preventScroll: true }); };
    const openError = item => {
      const next = href({ ...scope, skill: item.skill, error: item.id, focus: 'error' });
      if (location.hash === next) focusRoster(); else location.hash = next;
    };
    const focusSkills = () => {
      const section = document.getElementById('school-insights');
      section.scrollIntoView({ block: 'start' });
      section.querySelector('.school-insight-skill.selected').focus({ preventScroll: true });
    };
    const revisitSkills = event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0 || location.hash !== href({ ...scope, focus: 'skills' })) return;
      event.preventDefault(); focusSkills();
    };
    const chart = window.ICanSchoolCharts.levels(h, report, level => rankings.selectLevel(level));
    const rankings = window.ICanSchoolRankings.create(h, report, { onLevelChange: chart.select, registerCleanup });
    mount(h('div', { class: 'school-portal school-dashboard' },
      h('section', { class: 'school-dashboard-header' },
        h('div', {}, h('span', { class: 'identity-kicker' }, teacher ? 'KHÔNG GIAN GIÁO VIÊN' : 'KHÔNG GIAN NHÀ TRƯỜNG'),
          h('h1', {}, teacher ? (scope.class_name ? 'Báo cáo lớp ' + scope.class_name : 'Báo cáo các lớp phụ trách') : report.school.name),
          h('p', {}, teacher ? report.school.name : 'Thầy cô cùng nhìn rõ bức tranh năng lực tiếng Anh, để đồng hành với từng lớp học.')),
        accountActions(h, teacher ? viewer.name + ' (' + viewer.account + ')' : 'Báo cáo nhà trường', logout)),
      h('div', { class: 'school-context-line' }, h('span', {}, window.ICanIdentity.icon('calendar', 18), `Năm học ${report.school.year}`), h('span', {}, `Đợt đánh giá gần nhất ${report.school.date}`)),
      portalNav(h, viewer, 'report', { scope, onSkills: revisitSkills }),
      filters(h, report, teacher, setScope, viewer),
      exportBar(h, scope, report.school.name),
      teacher ? null : h('div', { class: 'school-scope-heading', 'aria-live': 'polite' }, h('h2', {}, scope.label), h('p', {}, `Phạm vi này có ${report.summary.total} học sinh thuộc ${report.summary.classes} lớp, đang xem kết quả ${service().skills[scope.skill].toLowerCase()}.`)),
      window.ICanSchoolCharts.metrics(h, report), h('div', { class: 'school-charts-grid' }, chart.node, window.ICanSchoolCharts.histogram(h, report)),
      window.ICanSchoolInsights.render(h, report, { onSelect: key => setScope({ skill: key, focus: 'skills' }), onError: openError, selectedError: errorId, roster: errorData ? window.ICanSchoolErrorStudents.create(h, errorData, query) : null }),
      rankings.node, h('p', { class: 'school-data-note' }, 'Điểm tổng thể là trung bình của bốn kỹ năng trong báo cáo. Thầy cô có thể chọn tên học sinh để xem kết quả Nghe, Đọc, Nói và Viết.')));
    if (query.get('focus') === 'skills') focusSkills();
    if (query.get('focus') === 'error' && errorData) focusRoster();
    if (query.get('focus') === 'rankings') { const target = document.getElementById('school-ranking-title'); target.setAttribute('tabindex', '-1'); target.scrollIntoView({ block: 'start' }); target.focus({ preventScroll: true }); }
  }
  window.ICanSchoolPortal = { render, href };
})();
