const form = document.querySelector('#kaiwa-registration');
const button = form.querySelector('button[type="submit"]');
const status = document.querySelector('#kaiwa-form-status');
let previousPayload;
let requestId;

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (button.disabled) return;

  button.disabled = true;
  status.textContent = 'Đang gửi thông tin đăng ký…';

  try {
    const fields = new FormData(form);
    const payload = Object.fromEntries(fields);
    const serialized = JSON.stringify(payload);
    if (serialized !== previousPayload) {
      requestId = crypto.randomUUID();
      previousPayload = serialized;
    }

    const response = await fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, requestId }),
      signal: AbortSignal.timeout(12000)
    });
    const result = await response.json();
    if (response.ok && result.ok === true) {
      status.textContent = 'Đã nhận thông tin đăng ký.';
      window.location.assign('https://thankyoutructuyen.edura.edu.vn/');
      return;
    }

    if (result.code === 'INVALID_LEAD') {
      status.textContent = 'Vui lòng kiểm tra lại thông tin và số điện thoại.';
    } else {
      status.textContent = 'Chưa thể gửi đăng ký. Vui lòng thử lại.';
    }
  } catch {
    status.textContent = 'Chưa thể gửi đăng ký. Vui lòng thử lại.';
  }
  button.disabled = false;
});

window.addEventListener('pageshow', event => {
  if (event.persisted) {
    button.disabled = false;
    status.textContent = '';
  }
});
