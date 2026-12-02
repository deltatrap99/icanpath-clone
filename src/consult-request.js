/* "Đăng ký nhận tư vấn" on a suggested product. A parent or student confirms a phone number (the one declared before the
   test, or another one) and ticks a consent box that is never ticked in advance and is separate from taking the test.
   The page that opens this dialog sends the request, so the dialog only collects and checks the answers. */
(() => {
  'use strict';
  const PHONE = /^(?:0|\+?84)(3|5|7|8|9)\d{8}$/;
  const normalise = (value) => String(value || '').replace(/[\s.\-()]/g, '');
  const key = (token) => 'ip_consult_' + token;
  const registered = (token) => { try { return JSON.parse(localStorage.getItem(key(token)) || '[]'); } catch { return []; } };
  const remember = (token, product) => { try { localStorage.setItem(key(token), JSON.stringify([...new Set([...registered(token), product])])); } catch { /* the button simply stays active */ } };

  // ctx: { h, token, product, declared (masked number or null), mascot, submit({ phone, consent }) -> { phone_masked }, onDone }
  function open(ctx) {
    const { h, token, product, declared } = ctx;
    const previous = document.activeElement;
    const state = { step: 'form', useDeclared: !!declared, phone: '', consent: false, error: '', done: null, busy: false };
    const panel = h('div', { class: 'ican-dialog card detail-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'consult-title' });
    const overlay = h('div', { class: 'ican-dialog-backdrop detail-backdrop', onclick: (event) => { if (event.target === overlay) close(); } }, panel);
    const close = () => { document.removeEventListener('keydown', onKey, true); overlay.remove(); if (previous?.focus) previous.focus(); if (state.done) ctx.onDone?.(); };
    const onKey = (event) => { if (event.key === 'Escape') { event.preventDefault(); close(); } };
    const errorLine = () => h('p', { class: 'detail-error', id: 'consult-error', role: 'alert', hidden: !state.error }, state.error);

    async function send() {
      if (state.busy) return;
      const typed = !declared || !state.useDeclared;
      if (typed && !PHONE.test(normalise(state.phone))) { state.error = 'Vui lòng nhập số điện thoại di động gồm 10 chữ số, bắt đầu bằng số 0, ví dụ 0912 345 678.'; return render(true); }
      if (!state.consent) { state.error = 'Phụ huynh/ học sinh vui lòng đánh dấu đồng ý để ICAN có thể liên hệ tư vấn.'; return render(true); }
      state.busy = true;
      try {
        state.done = await ctx.submit({ phone: typed ? state.phone : '', consent: true });
        remember(token, product);
        state.step = 'done'; state.error = '';
      } catch (error) { state.error = error.message || 'Chưa gửi được đăng ký, vui lòng thử lại.'; }
      state.busy = false; render();
    }
    function form() {
      const phone = h('input', { type: 'text', id: 'consult-phone', inputmode: 'tel', autocomplete: 'tel', placeholder: 'Ví dụ 0912 345 678', value: state.phone, oninput: (event) => { state.phone = event.target.value; } });
      const consent = h('input', { type: 'checkbox', id: 'consult-consent', checked: state.consent, onchange: (event) => { state.consent = event.target.checked; } });
      const source = declared ? h('div', { class: 'detail-options', role: 'radiogroup', 'aria-label': 'Số điện thoại nhận tư vấn' },
        [[true, `Dùng số đã khai báo ${declared}`], [false, 'Nhập số khác']].map(([value, label]) => h('label', { class: 'detail-option' + (state.useDeclared === value ? ' on' : '') },
          h('input', { type: 'radio', name: 'consult-source', value: String(value), checked: state.useDeclared === value, onchange: () => { state.useDeclared = value; state.error = ''; render(); } }), h('b', {}, label)))) : null;
      return [h('h2', { id: 'consult-title' }, `Đăng ký nhận tư vấn về ${product}`),
        h('p', {}, 'Để biết sản phẩm này có phù hợp hay không, phụ huynh/ học sinh có thể để lại số điện thoại, nhân viên ICAN sẽ liên hệ để tư vấn cụ thể hơn.'),
        source,
        h('div', { class: 'detail-phone' }, !declared || !state.useDeclared ? [h('label', { for: 'consult-phone' }, 'Số điện thoại'), phone] : null,
          h('label', { class: 'detail-consent', for: 'consult-consent' }, consent, h('span', {}, 'Tôi đồng ý để ICAN liên hệ tư vấn về sản phẩm này qua số điện thoại trên, việc này hoàn toàn không bắt buộc và không ảnh hưởng đến kết quả đánh giá.'))),
        errorLine(),
        h('div', { class: 'row ican-dialog-actions' }, h('button', { type: 'button', class: 'btn2', onclick: close }, 'Để sau'), h('button', { type: 'button', class: 'btn', id: 'consult-send', onclick: send }, 'Đăng ký tư vấn'))];
    }
    function done() {
      return [h('div', { class: 'detail-mascot', 'aria-hidden': 'true' }, ctx.mascot ? ctx.mascot('cheer') : null),
        h('h2', { id: 'consult-title' }, 'Đã ghi nhận đăng ký tư vấn'),
        h('p', { id: 'consult-summary' }, `Cảm ơn phụ huynh/ học sinh đã quan tâm, nhân viên ICAN sẽ liên hệ tư vấn về ${product} qua số ${state.done?.phone_masked || 'điện thoại đã chọn'}.`),
        h('div', { class: 'row ican-dialog-actions' }, h('button', { type: 'button', class: 'btn', id: 'consult-close', onclick: close }, 'Đóng'))];
    }
    function render(focusField) {
      panel.replaceChildren(...(state.step === 'done' ? done() : form()).filter(Boolean));
      const first = panel.querySelector('#consult-phone, #consult-consent, #consult-close');
      (focusField ? panel.querySelector(state.error.includes('đồng ý') ? '#consult-consent' : '#consult-phone') : first)?.focus();
    }
    document.addEventListener('keydown', onKey, true);
    document.body.append(overlay);
    render();
    return { close };
  }
  window.ICanConsult = { open, registered, PHONE };
})();
