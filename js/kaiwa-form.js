const form = document.querySelector('#kaiwa-registration');
const button = form.querySelector('button[type="submit"]');
const status = document.querySelector('#kaiwa-form-status');
let previousPayload;
let requestId;

const query = new URLSearchParams(window.location.search);
const tracking = { kocCode: query.get('koc') || '' };
for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) {
  if (query.has(key)) tracking[key] = query.get(key);
}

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
      body: JSON.stringify({ ...payload, requestId, ...tracking }),
      signal: AbortSignal.timeout(12000)
    });
    const result = await response.json();
    if (response.ok && result.ok === true) {
      status.textContent = 'Đã nhận thông tin đăng ký.';
      window.location.assign('https://thankyoutructuyen.edura.edu.vn/');
      return;
    }

    if (result.code === 'INVALID_LEAD') {
      status.textContent = 'Vui lòng kiểm tra họ tên, trình độ tiếng Nhật và số Zalo.';
    } else if (result.code === 'INVALID_FACEBOOK_URL') {
      status.textContent = 'Vui lòng nhập link Facebook hợp lệ.';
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
