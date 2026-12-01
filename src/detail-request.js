/* Full report gate. After the test a student sees a preview that ends at the overall level. The full report opens in
   one of two ways: verify a phone number with a code sent by SMS or Zalo ZNS, or ask the teacher to send it later.
   This is a browser-local demo. No message leaves the browser, so every code is DEMO_CODE and only a
   masked phone number is stored. A production service must send and check the code on the server. */
(() => {
  'use strict';
  const CHANNELS = { sms: { label: 'SMS', via: 'tin nhắn SMS' }, zns: { label: 'Zalo ZNS', via: 'Zalo ZNS' } };
  const PHONE = /^(?:0|\+?84)(3|5|7|8|9)\d{8}$/;
  const OTP_TTL = 5 * 60 * 1000, OTP_RESEND = 30 * 1000, OTP_MAX_TRIES = 5;
  // No carrier is connected, so every code in this demo is the same. Set it to null once a real SMS or ZNS service sends the codes.
  const DEMO_CODE = '123456';
  const later = token => 'ip_detail_later_' + token;
  const unlockedKey = token => 'ip_report_unlocked_' + token;
  const normalise = value => String(value || '').replace(/[\s.\-()]/g, '');
  const toLocal = value => normalise(value).replace(/^\+?84/, '0');
  const mask = value => { const local = toLocal(value); return local.slice(0, 3) + ' *** ' + local.slice(-3); };
  const demo = () => window.ICanDemo;
  const records = () => { const d = demo(); if (!d?.db) return {}; if (!d.db.detail_requests || typeof d.db.detail_requests !== 'object') d.db.detail_requests = {}; return d.db.detail_requests; };
  const existing = token => records()[token] || null;
  const remember = (token, student, entry) => { records()[token] = { token, student_id: student.student_id || null, class_name: student.class_name || '', created_at: Date.now(), ...entry }; demo()?.save?.(); };
  const isUnlocked = token => { try { return localStorage.getItem(unlockedKey(token)) === '1'; } catch { return false; } };
  const unlock = token => { try { localStorage.setItem(unlockedKey(token), '1'); } catch { /* the report stays open for this visit only */ } };

  // One-time codes live in memory only, they expire after five minutes and allow five tries.
  const pending = new Map();
  function sendCode(token, channel, phone, fixed, masked) {
    const bytes = new Uint32Array(1); (globalThis.crypto || window.crypto).getRandomValues(bytes);
    const code = fixed || String(100000 + (bytes[0] % 900000));
    pending.set(token, { code, channel, phone: phone ? toLocal(phone) : null, masked: masked || mask(phone), expires: Date.now() + OTP_TTL, sentAt: Date.now(), tries: 0 });
    return code;
  }
  function checkCode(token, input) {
    const entry = pending.get(token);
    if (!entry) return { ok: false, error: 'Chưa nhận được mã xác thực, vui lòng gửi mã mới để tiếp tục.' };
    if (Date.now() > entry.expires) { pending.delete(token); return { ok: false, error: 'Mã xác thực đã hết hạn sau 5 phút, vui lòng gửi mã mới.' }; }
    if (entry.tries >= OTP_MAX_TRIES) { pending.delete(token); return { ok: false, error: 'Mã đã nhập sai quá 5 lần, vui lòng gửi mã mới để thử lại.' }; }
    if (normalise(input) !== entry.code) { entry.tries++; return { ok: false, error: `Mã xác thực chưa đúng, bạn còn ${OTP_MAX_TRIES - entry.tries} lần thử.` }; }
    pending.delete(token);
    return { ok: true, entry };
  }

  function open(ctx) {
    const { h, token, student, mascot } = ctx;
    const previous = document.activeElement;
    const declared = ctx.contact?.phone_masked || null;
    const state = { step: ctx.start || 'invite', channel: 'sms', useDeclared: !!declared, phone: '', consent: false, error: '', code: '' };
    const panel = h('div', { class: 'ican-dialog card detail-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'detail-title' });
    const overlay = h('div', { class: 'ican-dialog-backdrop detail-backdrop', onclick: event => { if (event.target === overlay) dismiss(); } }, panel);
    let ticker = null;
    const close = () => { clearInterval(ticker); document.removeEventListener('keydown', onKey, true); overlay.remove(); if (previous?.focus) previous.focus(); ctx.onChange?.(); };
    const dismiss = () => { if (!existing(token) && !isUnlocked(token)) { try { localStorage.setItem(later(token), '1'); } catch { /* the pop-up may show again */ } } close(); };
    const onKey = event => { if (event.key === 'Escape') { event.preventDefault(); dismiss(); } };
    const mascotBox = () => h('div', { class: 'detail-mascot', 'aria-hidden': 'true' }, mascot ? mascot('cheer') : null);
    const actions = (...buttons) => h('div', { class: 'row ican-dialog-actions' }, ...buttons);
    const back = to => h('button', { type: 'button', class: 'btn2', onclick: () => go(to) }, 'Quay lại');
    const errorLine = () => h('p', { class: 'detail-error', id: 'detail-error', role: 'alert', hidden: !state.error }, state.error);

    function invite() {
      return [mascotBox(), h('h2', { id: 'detail-title' }, 'Phụ huynh hoặc học sinh có muốn xem báo cáo đầy đủ không?'),
        h('p', {}, 'Báo cáo đầy đủ gồm điểm từng kỹ năng, nhận xét và lộ trình luyện tập dành riêng cho học sinh.'),
        actions(h('button', { type: 'button', class: 'btn2', onclick: dismiss }, 'Để sau'), h('button', { type: 'button', class: 'btn', id: 'detail-yes', onclick: () => go('choose') }, 'Có, tôi muốn xem'))];
    }
    function choose() {
      return [h('h2', { id: 'detail-title' }, 'Chọn cách xem báo cáo đầy đủ'),
        h('div', { class: 'detail-options' },
          h('button', { type: 'button', class: 'detail-option', id: 'detail-pick-phone', onclick: () => go('phone') }, h('b', {}, 'Nhận mã xác thực qua số điện thoại')),
          h('button', { type: 'button', class: 'detail-option', id: 'detail-pick-teacher', onclick: () => go('teacher') }, h('b', {}, 'Nhận qua giáo viên'))),
        actions(back('invite'))];
    }
    function phoneStep() {
      const phone = h('input', { type: 'text', id: 'detail-phone', inputmode: 'tel', autocomplete: 'tel', placeholder: 'Ví dụ 0912 345 678', value: state.phone, oninput: event => { state.phone = event.target.value; } });
      const consent = h('input', { type: 'checkbox', id: 'detail-consent', checked: state.consent, onchange: event => { state.consent = event.target.checked; } });
      const tabs = h('div', { class: 'detail-channel', role: 'radiogroup', 'aria-label': 'Nhận mã qua' }, Object.entries(CHANNELS).map(([key, item]) => h('label', { class: state.channel === key ? 'on' : '' },
        h('input', { type: 'radio', name: 'detail-channel', value: key, checked: state.channel === key, onchange: () => { state.channel = key; state.error = ''; render(); } }), item.label)));
      const source = declared ? h('div', { class: 'detail-options', role: 'radiogroup', 'aria-label': 'Số điện thoại nhận mã' },
        [[true, `Số đã khai báo ${declared}`], [false, 'Nhập số khác']].map(([value, label]) => h('label', { class: 'detail-option' + (state.useDeclared === value ? ' on' : '') },
          h('input', { type: 'radio', name: 'detail-source', value: String(value), checked: state.useDeclared === value, onchange: () => { state.useDeclared = value; state.error = ''; render(); } }), h('b', {}, label)))) : null;
      const typed = !declared || !state.useDeclared;
      return [h('h2', { id: 'detail-title' }, 'Chọn số điện thoại nhận mã xác thực'), tabs, source,
        h('div', { class: 'detail-phone' }, typed ? [h('label', { for: 'detail-phone' }, 'Số điện thoại'), phone] : null,
          h('label', { class: 'detail-consent', for: 'detail-consent' }, consent, h('span', {}, 'Tôi đồng ý nhận tin nhắn chứa mã xác thực đến số này.'))),
        errorLine(), actions(back(ctx.start === 'phone' ? null : 'choose'), h('button', { type: 'button', class: 'btn', id: 'detail-send', onclick: sendFromPhone }, 'Gửi mã xác thực'))];
    }
    function otpStep() {
      const entry = pending.get(token);
      const input = h('input', { type: 'text', id: 'detail-code', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: '6', placeholder: 'Nhập mã xác thực', value: state.code, oninput: event => { state.code = event.target.value; } });
      const resend = h('button', { type: 'button', class: 'btn-ghost small', id: 'detail-resend', onclick: resendCode }, 'Gửi lại mã');
      const tick = () => { const wait = entry ? Math.ceil((entry.sentAt + OTP_RESEND - Date.now()) / 1000) : 0; resend.disabled = wait > 0; resend.textContent = wait > 0 ? `Gửi lại mã sau ${wait} giây` : 'Gửi lại mã'; };
      ticker = setInterval(tick, 1000); tick();
      return [h('h2', { id: 'detail-title' }, 'Nhập mã xác thực'),
        h('p', {}, entry ? `Mã xác thực đã được gửi qua ${CHANNELS[entry.channel].via} đến số ${entry.masked}, mã có hiệu lực trong 5 phút.` : 'Vui lòng gửi mã mới để tiếp tục.'),
        input, errorLine(), h('div', { class: 'detail-resend' }, resend),
        actions(back('phone'), h('button', { type: 'button', class: 'btn', id: 'detail-verify', onclick: verify }, 'Xác nhận'))];
    }
    function teacherStep() {
      return [h('h2', { id: 'detail-title' }, 'Nhận báo cáo qua giáo viên'),
        h('p', {}, `Thầy cô lớp ${student.class_name || student.grade || ''} sẽ nhận yêu cầu và gửi báo cáo đầy đủ lại sau.`),
        actions(back(ctx.start === 'teacher' ? null : 'choose'), h('button', { type: 'button', class: 'btn', id: 'detail-teacher-send', onclick: requestTeacher }, 'Gửi yêu cầu'))];
    }
    function teacherDone() {
      return [mascotBox(), h('h2', { id: 'detail-title' }, 'Đã gửi yêu cầu tới giáo viên'), h('p', { id: 'detail-summary' }, 'Thầy cô sẽ gửi báo cáo đầy đủ lại sau, bạn chưa cần làm thêm gì.'),
        actions(h('button', { type: 'button', class: 'btn', id: 'detail-close', onclick: close }, 'Đóng'))];
    }
    function sendFromPhone() {
      const usingDeclared = declared && state.useDeclared;
      if (!usingDeclared && !PHONE.test(normalise(state.phone))) { state.error = 'Vui lòng nhập số điện thoại di động gồm 10 chữ số, bắt đầu bằng số 0, ví dụ 0912 345 678.'; return render(true); }
      if (!state.consent) { state.error = 'Vui lòng đánh dấu đồng ý nhận tin nhắn để hệ thống gửi mã xác thực.'; return render(true); }
      sendCode(token, state.channel, usingDeclared ? null : state.phone, DEMO_CODE, usingDeclared ? declared : null); state.code = ''; go('otp');
    }
    function resendCode() { const entry = pending.get(token); if (!entry) return go('phone'); sendCode(token, entry.channel, entry.phone, DEMO_CODE, entry.masked); state.code = ''; state.error = ''; render(); }
    function verify() {
      const result = checkCode(token, state.code);
      if (!result.ok) { state.error = result.error; return render(true); }
      remember(token, student, { method: 'otp', channel: result.entry.channel, phone_masked: result.entry.masked, status: 'verified' });
      unlock(token); close(); ctx.onUnlock?.();
    }
    function requestTeacher() { remember(token, student, { method: 'teacher', channel: null, phone_masked: null, status: 'queued' }); go('teacherDone'); }
    function go(step) { if (step === null) return dismiss(); state.step = step; state.error = ''; render(); }
    function render(focusField) {
      clearInterval(ticker);
      const views = { invite, choose, phone: phoneStep, otp: otpStep, teacher: teacherStep, teacherDone };
      panel.replaceChildren(...(views[state.step] || invite)().filter(Boolean));
      const first = panel.querySelector('#detail-yes, #detail-pick-phone, #detail-phone, #detail-code, #detail-teacher-send, #detail-close');
      const field = focusField ? panel.querySelector('#detail-phone, #detail-code') : null;
      (field || first)?.focus();
    }
    document.addEventListener('keydown', onKey, true);
    document.body.append(overlay);
    render();
    return { close };
  }

  // A preview page opens the pop-up once per report. Choosing "Để sau" or sending a request stops it from returning on its own.
  function autoOpen(ctx) {
    let skip = false;
    try { skip = localStorage.getItem(later(ctx.token)) === '1'; } catch { /* treat as not seen */ }
    if (skip || existing(ctx.token) || isUnlocked(ctx.token) || document.querySelector('.detail-backdrop')) return null;
    return open(ctx);
  }
  // The card under the preview. It stands in for the full report until the phone is verified.
  function gateCard(ctx) {
    const { h, token } = ctx;
    const box = h('div', { class: 'card detail-card', id: 'detail-card' });
    const draw = () => {
      const entry = existing(token);
      const asked = entry?.method === 'teacher';
      box.replaceChildren(...[
        h('h2', {}, 'Báo cáo đầy đủ'),
        h('p', {}, 'Đây là phần tóm tắt trình độ. Báo cáo đầy đủ có điểm từng kỹ năng, nhận xét và lộ trình luyện tập, phụ huynh hoặc học sinh có thể nhận mã xác thực qua số điện thoại, hoặc nhờ giáo viên gửi lại.'),
        asked ? h('p', { class: 'card tint-green detail-status', id: 'detail-status' }, 'Đã gửi yêu cầu tới giáo viên, thầy cô sẽ gửi báo cáo lại sau.') : null,
        h('div', { class: 'row' },
          h('button', { type: 'button', class: 'btn', id: 'detail-open-phone', onclick: () => open({ ...ctx, start: 'phone', onChange: draw }) }, 'Nhận mã xác thực qua SMS hoặc ZNS'),
          asked ? null : h('button', { type: 'button', class: 'btn2', id: 'detail-open-teacher', onclick: () => open({ ...ctx, start: 'teacher', onChange: draw }) }, 'Nhận qua giáo viên'))].filter(Boolean));
    };
    draw();
    return box;
  }
  window.ICanDetailRequest = { open, autoOpen, gateCard, isUnlocked, existing, mask, toLocal, PHONE, checkCode, sendCode, channels: CHANNELS };
})();
