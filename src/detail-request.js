/* "Nhận bảng kết quả chi tiết": the pop-up shown on a student's result page, plus the card that reopens it.
   Steps: invitation, choose a delivery channel (SMS, Zalo ZNS or through the teacher), confirmation.
   This is a browser-local demo, a request is stored in ICanDemo.db.detail_requests and nothing is sent to a carrier.
   Only a masked phone number is kept, so a production service must collect the full number on the server. */
(() => {
  'use strict';
  const CHANNELS = {
    sms: { label: 'Tin nhắn SMS', via: 'tin nhắn SMS', hint: 'Bảng kết quả được gửi đến số điện thoại em nhập, thường là số của phụ huynh.', phone: true },
    zns: { label: 'Zalo (ZNS)', via: 'Zalo ZNS', hint: 'Bảng kết quả được gửi qua Zalo đến số điện thoại em nhập, số này cần có tài khoản Zalo.', phone: true },
    teacher: { label: 'Nhận qua giáo viên', hint: 'Giáo viên của lớp nhận bảng kết quả và chuyển lại cho em, em không cần nhập số điện thoại.', phone: false },
  };
  const PHONE = /^(?:0|\+?84)(3|5|7|8|9)\d{8}$/;
  const later = token => 'ip_detail_later_' + token;
  const normalise = value => String(value || '').replace(/[\s.\-()]/g, '');
  const toLocal = value => normalise(value).replace(/^\+?84/, '0');
  const mask = value => { const local = toLocal(value); return local.slice(0, 3) + ' *** ' + local.slice(-3); };
  const demo = () => window.ICanDemo;
  const records = () => { const d = demo(); if (!d?.db) return {}; if (!d.db.detail_requests || typeof d.db.detail_requests !== 'object') d.db.detail_requests = {}; return d.db.detail_requests; };
  const existing = token => records()[token] || null;
  function save(token, student, channel, phone) {
    const entry = { token, student_id: student.student_id || null, class_name: student.class_name || '', channel, phone_masked: CHANNELS[channel].phone ? mask(phone) : null, status: 'queued', created_at: Date.now() };
    records()[token] = entry; demo()?.save?.();
    return entry;
  }
  const summary = entry => entry.channel === 'teacher'
    ? 'Giáo viên của lớp sẽ nhận bảng kết quả và chuyển lại cho em.'
    : `Bảng kết quả sẽ được gửi qua ${CHANNELS[entry.channel].via} đến số ${entry.phone_masked}.`;

  function open(ctx) {
    const { h, token, student, mascot } = ctx;
    const previous = document.activeElement;
    const saved = existing(token);
    const state = { step: saved && ctx.reopen ? 'channel' : 'invite', channel: saved?.channel || 'sms', phone: '', consent: false, error: '' };
    const panel = h('div', { class: 'ican-dialog card detail-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'detail-title' });
    const overlay = h('div', { class: 'ican-dialog-backdrop detail-backdrop', onclick: event => { if (event.target === overlay) dismiss(); } }, panel);
    const close = () => { document.removeEventListener('keydown', onKey, true); overlay.remove(); if (previous?.focus) previous.focus(); ctx.onChange?.(); };
    const dismiss = () => { if (state.step !== 'done' && !existing(token)) { try { localStorage.setItem(later(token), '1'); } catch { /* the pop-up simply may show again */ } } close(); };
    const onKey = event => { if (event.key === 'Escape') { event.preventDefault(); dismiss(); } };

    function invite() {
      return [
        h('div', { class: 'detail-mascot', 'aria-hidden': 'true' }, mascot ? mascot('cheer') : null),
        h('h2', { id: 'detail-title' }, 'Em có muốn nhận bảng kết quả chi tiết không?'),
        h('p', {}, 'Bảng kết quả chi tiết gồm điểm và trình độ của từng kỹ năng, nhận xét cho phần Nói và phần Viết, cùng lộ trình luyện tập dành riêng cho em, để em và phụ huynh dễ xem lại và lưu giữ.'),
        h('div', { class: 'row ican-dialog-actions' },
          h('button', { type: 'button', class: 'btn2', onclick: dismiss }, 'Để sau'),
          h('button', { type: 'button', class: 'btn', id: 'detail-yes', onclick: () => go('channel') }, 'Có, em muốn nhận')),
      ];
    }
    function channelStep() {
      const choice = CHANNELS[state.channel];
      const phone = h('input', { type: 'tel', id: 'detail-phone', inputmode: 'tel', autocomplete: 'tel', placeholder: 'Ví dụ 0912 345 678', value: state.phone, oninput: event => { state.phone = event.target.value; } });
      const consent = h('input', { type: 'checkbox', id: 'detail-consent', checked: state.consent, onchange: event => { state.consent = event.target.checked; } });
      const error = h('p', { class: 'detail-error', id: 'detail-error', role: 'alert', hidden: !state.error }, state.error);
      const options = Object.entries(CHANNELS).map(([key, item]) => h('label', { class: 'detail-option' + (state.channel === key ? ' on' : '') },
        h('input', { type: 'radio', name: 'detail-channel', value: key, checked: state.channel === key, onchange: () => { state.channel = key; state.error = ''; render(); } }),
        h('span', {}, h('b', {}, item.label), h('small', {}, item.hint))));
      return [
        h('h2', { id: 'detail-title' }, 'Em muốn nhận bảng kết quả bằng cách nào?'),
        h('p', { class: 'small muted' }, 'Em chọn một cách nhận, hệ thống sẽ ghi nhận yêu cầu của em.'),
        h('div', { class: 'detail-options', role: 'radiogroup', 'aria-label': 'Cách nhận bảng kết quả' }, options),
        choice.phone ? h('div', { class: 'detail-phone' }, h('label', { for: 'detail-phone' }, 'Số điện thoại nhận bảng kết quả'), phone,
          h('label', { class: 'detail-consent', for: 'detail-consent' }, consent, h('span', {}, 'Em đồng ý để ICANPath gửi bảng kết quả chi tiết đến số điện thoại này, em có thể nhờ phụ huynh nhập số của phụ huynh.'))) : h('p', { class: 'card tint-blue detail-teacher' }, `Giáo viên của lớp ${student.class_name || student.grade || ''} sẽ nhận bảng kết quả này và chuyển lại cho em, em không cần nhập thêm thông tin.`),
        error,
        h('div', { class: 'row ican-dialog-actions' },
          h('button', { type: 'button', class: 'btn2', onclick: () => go('invite') }, 'Quay lại'),
          h('button', { type: 'button', class: 'btn', id: 'detail-send', onclick: submit }, 'Gửi yêu cầu')),
      ];
    }
    function doneStep() {
      const entry = existing(token);
      return [
        h('div', { class: 'detail-mascot', 'aria-hidden': 'true' }, mascot ? mascot('cheer') : null),
        h('h2', { id: 'detail-title' }, 'Yêu cầu của em đã được ghi nhận'),
        h('p', { id: 'detail-summary' }, entry ? summary(entry) : ''),
        h('p', { class: 'small muted' }, 'Đây là bản trình diễn nên hệ thống chưa gửi tin nhắn thật, khi triển khai chính thức bảng kết quả sẽ được gửi theo cách em đã chọn.'),
        h('div', { class: 'row ican-dialog-actions' }, h('button', { type: 'button', class: 'btn', id: 'detail-close', onclick: close }, 'Đóng')),
      ];
    }
    function submit() {
      if (CHANNELS[state.channel].phone) {
        if (!PHONE.test(normalise(state.phone))) { state.error = 'Em hãy nhập số điện thoại di động gồm 10 chữ số, bắt đầu bằng số 0, ví dụ 0912 345 678.'; return render(true); }
        if (!state.consent) { state.error = 'Em hãy đánh dấu đồng ý nhận tin nhắn để chúng tôi có thể gửi bảng kết quả cho em.'; return render(true); }
      }
      save(token, student, state.channel, state.phone);
      state.error = ''; go('done');
    }
    function go(step) { state.step = step; state.error = ''; render(); }
    function render(focusError) {
      panel.replaceChildren(...(state.step === 'invite' ? invite() : state.step === 'channel' ? channelStep() : doneStep()));
      const target = focusError ? panel.querySelector('#detail-phone, #detail-send') : panel.querySelector('#detail-yes, .detail-option input:checked, #detail-close');
      if (target) target.focus();
    }
    document.addEventListener('keydown', onKey, true);
    document.body.append(overlay);
    render();
    return { close };
  }

  // A result page opens the pop-up once per report. Choosing "Để sau" or sending a request stops it from returning on its own.
  function autoOpen(ctx) {
    let skip = false;
    try { skip = localStorage.getItem(later(ctx.token)) === '1'; } catch { /* treat as not seen */ }
    if (skip || existing(ctx.token) || document.querySelector('.detail-backdrop')) return null;
    return open(ctx);
  }
  function card(ctx) {
    const { h, token } = ctx;
    const entry = existing(token);
    const box = h('div', { class: 'card noprint detail-card', id: 'detail-card' });
    const draw = () => {
      const current = existing(token);
      box.replaceChildren(
        h('h3', {}, 'Bảng kết quả chi tiết'),
        h('p', { class: 'small muted' }, current ? summary(current) : 'Em có thể nhận bảng kết quả chi tiết qua tin nhắn SMS, Zalo ZNS hoặc nhờ giáo viên chuyển lại cho em.'),
        h('div', { class: 'row' }, h('button', { type: 'button', class: current ? 'btn2' : 'btn-blue', id: 'detail-open', onclick: () => open({ ...ctx, reopen: !!current, onChange: draw }) }, current ? 'Đổi cách nhận' : 'Nhận bảng kết quả chi tiết')));
    };
    draw();
    return box;
  }
  window.ICanDetailRequest = { open, autoOpen, card, existing, mask, toLocal, PHONE, channels: CHANNELS };
})();
