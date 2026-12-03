import { apiRequest, setStatusBanner } from './app.js';

const form = document.getElementById('verify-email-form');
const codeInput = document.getElementById('verificationCode');
const verifyBtn = document.getElementById('verify-continue-btn');
const resendBtn = document.getElementById('resend-code-btn');
const changeEmailLink = document.getElementById('change-email-link');
const subtitleEl = document.getElementById('verify-email-subtitle');
const statusEl = document.getElementById('email-status');

const params = new URLSearchParams(window.location.search);
let activeSessionId = params.get('sessionId') || sessionStorage.getItem('sv_session_id') || '';

async function initSession() {
  if (!activeSessionId) {
    const cachedMasked = sessionStorage.getItem('sv_masked_email');
    if (cachedMasked) {
      subtitleEl.textContent = `Enter the code sent to ${cachedMasked}.`;
    }
    return;
  }

  changeEmailLink.href = `/verify-details?sessionId=${encodeURIComponent(activeSessionId)}`;

  try {
    const session = await apiRequest(`/api/verification/session/${encodeURIComponent(activeSessionId)}`);
    subtitleEl.textContent = `Enter the code sent to ${session.maskedEmail}.`;
    sessionStorage.setItem('sv_masked_email', session.maskedEmail);

    const devCode = sessionStorage.getItem('sv_dev_code');
    if (devCode && !session.isVerified) {
      setStatusBanner(statusEl, 'info', `Verification code sent (local preview code: ${devCode}).`);
    }
  } catch {
    // Keep default masked email when accessed directly without a session.
  }
}

initSession();

codeInput.addEventListener('input', () => {
  codeInput.value = codeInput.value.replace(/\D/g, '').slice(0, 6);
});

resendBtn.addEventListener('click', async () => {
  if (!activeSessionId) {
    setStatusBanner(statusEl, 'error', 'Please enter your student details first so we know where to send the code.');
    return;
  }

  resendBtn.disabled = true;
  try {
    const result = await apiRequest('/api/verification/resend', {
      method: 'POST',
      body: JSON.stringify({ sessionId: activeSessionId })
    });

    if (result.devCode) {
      sessionStorage.setItem('sv_dev_code', result.devCode);
      setStatusBanner(statusEl, 'info', `A new code was sent to ${result.maskedEmail} (local preview code: ${result.devCode}).`);
    } else {
      setStatusBanner(statusEl, 'info', `A new code was sent to ${result.maskedEmail}.`);
    }
  } catch (error) {
    setStatusBanner(statusEl, 'error', error.message);
  } finally {
    resendBtn.disabled = false;
  }
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  if (!activeSessionId) {
    setStatusBanner(statusEl, 'error', 'No active verification session. Please submit your details first.');
    return;
  }

  const code = codeInput.value.trim();
  if (code.length !== 6) {
    setStatusBanner(statusEl, 'error', 'Please enter the 6-digit verification code.');
    return;
  }

  verifyBtn.disabled = true;
  verifyBtn.textContent = 'Verifying...';

  try {
    const result = await apiRequest('/api/verification/verify', {
      method: 'POST',
      body: JSON.stringify({ sessionId: activeSessionId, code })
    });

    sessionStorage.removeItem('sv_dev_code');
    setStatusBanner(
      statusEl,
      'success',
      `Email verified for ${result.fullName} (${result.registrationNumber}). You may now proceed to Step 02: Write your case.`
    );
  } catch (error) {
    setStatusBanner(statusEl, 'error', error.message);
  } finally {
    verifyBtn.disabled = false;
    verifyBtn.textContent = 'Verify & continue';
  }
});
