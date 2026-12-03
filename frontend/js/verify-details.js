import { apiRequest, setStatusBanner } from './app.js';

const form = document.getElementById('verify-details-form');
const submitBtn = document.getElementById('send-code-btn');
const statusEl = document.getElementById('details-status');

const regInput = document.getElementById('registrationNumber');
const nameInput = document.getElementById('fullName');
const emailInput = document.getElementById('email');
const contactInput = document.getElementById('contactNumber');

async function prefillFromSession() {
  const params = new URLSearchParams(window.location.search);
  const sessionId = params.get('sessionId') || sessionStorage.getItem('sv_session_id');
  if (!sessionId) return;

  try {
    const session = await apiRequest(`/api/verification/session/${encodeURIComponent(sessionId)}`);
    regInput.value = session.registrationNumber || '';
    nameInput.value = session.fullName || '';
    emailInput.value = session.email || '';
    contactInput.value = session.contactNumber || '';
  } catch {
    // Ignore expired or missing session during prefill.
  }
}

prefillFromSession();

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  setStatusBanner(statusEl, '', '');

  const payload = {
    registrationNumber: regInput.value.trim(),
    fullName: nameInput.value.trim(),
    email: emailInput.value.trim(),
    contactNumber: contactInput.value.trim()
  };

  if (!payload.registrationNumber || !payload.fullName || !payload.email || !payload.contactNumber) {
    setStatusBanner(statusEl, 'error', 'Please fill in all student detail fields.');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Sending...';

  try {
    const result = await apiRequest('/api/verification/send', {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    sessionStorage.setItem('sv_session_id', result.sessionId);
    sessionStorage.setItem('sv_masked_email', result.maskedEmail);
    if (result.devCode) {
      sessionStorage.setItem('sv_dev_code', result.devCode);
    }

    window.location.href = `/verify-email?sessionId=${encodeURIComponent(result.sessionId)}`;
  } catch (error) {
    setStatusBanner(statusEl, 'error', error.message);
    submitBtn.disabled = false;
    submitBtn.textContent = 'Send verification code';
  }
});
