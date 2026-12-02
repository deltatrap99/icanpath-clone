/* Search and filter of the student lists of a campaign, shared by the GE console, the school portal and the teacher view.
   The search text is split into words, and every word has to match the name, the class or the phone number of the student.
   Names and classes ignore case and accents, phone numbers ignore spaces, dots and a leading +84. */
(() => {
  'use strict';
  const fold = value => String(value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();
  const digits = value => String(value ?? '').replace(/\D/g, '').replace(/^84/, '0');
  const read = student => ({
    name: fold(student.full_name ?? student.name),
    className: fold(student.class_name).replace(/[^a-z0-9]/g, ''),
    phone: digits(student.phone ?? student.contact_phone),
    status: student.status === 'completed' ? 'completed' : 'active',
  });
  function match(student, { q = '', status = '', class_name = '' } = {}) {
    const item = read(student);
    if (status && item.status !== status) return false;
    if (class_name && item.className !== fold(class_name).replace(/[^a-z0-9]/g, '')) return false;
    // A phone number typed with spaces, dots or +84 is read as one number.
    if (/^[\d\s.+()\-]+$/.test(String(q).trim()) && digits(q).length >= 3) return item.phone.includes(digits(q));
    const words = fold(q).split(' ').filter(Boolean);
    return words.every(word => {
      const compact = word.replace(/[^a-z0-9]/g, '');
      const number = digits(word);
      return item.name.includes(word) || (compact && item.className.includes(compact)) || (number.length >= 3 && item.phone.includes(number));
    });
  }
  const filter = (students, query) => students.filter(student => match(student, query));
  const active = (query = {}) => Boolean(String(query.q || '').trim() || query.status || query.class_name);
  // The filter controls. The caller keeps the state object ({ q, status, class_name }) and redraws its list in onChange.
  function bar(h, { classes = [], state, onChange }) {
    const field = (label, control, id) => h('div', {}, h('label', { for: id }, label), control);
    const search = h('input', { type: 'search', id: 'student-search', value: state.q || '', placeholder: 'Họ tên, số điện thoại hoặc lớp', autocomplete: 'off', oninput: event => { state.q = event.target.value; onChange(); } });
    const status = h('select', { id: 'student-status', onchange: event => { state.status = event.target.value; onChange(); } },
      [['', 'Mọi trạng thái'], ['completed', 'Hoàn thành'], ['active', 'Đang làm bài']].map(([value, label]) => h('option', { value, selected: (state.status || '') === value }, label)));
    const group = classes.length > 1 ? h('select', { id: 'student-class', onchange: event => { state.class_name = event.target.value; onChange(); } },
      h('option', { value: '' }, 'Tất cả lớp'), classes.map(name => h('option', { value: name, selected: state.class_name === name }, 'Lớp ' + name))) : null;
    const reset = h('button', { type: 'button', class: 'btn2 small', id: 'student-reset', onclick: () => { state.q = ''; state.status = ''; state.class_name = ''; search.value = ''; status.value = ''; if (group) group.value = ''; onChange(); } }, 'Xóa bộ lọc');
    return h('div', { class: 'student-filter', role: 'search' }, field('Tìm học sinh', search, 'student-search'), field('Trạng thái', status, 'student-status'), group ? field('Lớp', group, 'student-class') : null, reset);
  }
  window.ICanStudentFilter = { match, filter, active, bar };
})();
