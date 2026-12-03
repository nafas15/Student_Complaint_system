export async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'Something went wrong. Please try again.');
  }
  return data;
}

export function setStatusBanner(element, type, message) {
  if (!element) return;
  if (!message) {
    element.textContent = '';
    element.className = 'status-banner';
    return;
  }
  element.textContent = message;
  element.className = `status-banner is-visible is-${type}`;
}

export function createModal(title, bodyHtml) {
  let backdrop = document.getElementById('sv-modal-backdrop');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.id = 'sv-modal-backdrop';
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="sv-modal-title">
        <div class="modal-header">
          <h2 id="sv-modal-title" class="modal-title"></h2>
          <button type="button" class="modal-close" aria-label="Close modal">&times;</button>
        </div>
        <div id="sv-modal-body"></div>
      </div>
    `;
    document.body.appendChild(backdrop);

    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop || event.target.closest('.modal-close')) {
        backdrop.classList.remove('is-open');
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        backdrop.classList.remove('is-open');
      }
    });
  }

  backdrop.querySelector('#sv-modal-title').textContent = title;
  backdrop.querySelector('#sv-modal-body').innerHTML = bodyHtml;
  backdrop.classList.add('is-open');
  return backdrop;
}

function openTrackCaseModal() {
  const modal = createModal(
    'Track a case',
    `
      <form id="track-case-form" class="modal-form">
        <div class="field-group">
          <label for="track-case-ref" class="field-label">Case reference number</label>
          <input id="track-case-ref" class="field-input" type="text" placeholder="e.g. SV-2026-001" required />
        </div>
        <button type="submit" class="btn btn-primary">Check status</button>
        <div id="track-case-output"></div>
      </form>
    `
  );

  const form = modal.querySelector('#track-case-form');
  const output = modal.querySelector('#track-case-output');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const ref = modal.querySelector('#track-case-ref').value.trim();
    output.innerHTML = '';
    try {
      const { caseItem } = await apiRequest(`/api/cases/track?ref=${encodeURIComponent(ref)}`);
      output.innerHTML = `
        <div class="case-result">
          <strong>${escapeHtml(caseItem.case_reference)}</strong> — ${escapeHtml(caseItem.status)}<br />
          <span>${escapeHtml(caseItem.title)} (${escapeHtml(caseItem.category)})</span><br />
          <small>${escapeHtml(caseItem.description)}</small>
        </div>
      `;
    } catch (error) {
      output.innerHTML = `<div class="status-banner is-visible is-error">${escapeHtml(error.message)}</div>`;
    }
  });
}

function openStaffLoginModal() {
  const modal = createModal(
    'Staff login',
    `
      <form id="staff-login-form" class="modal-form">
        <div class="field-group">
          <label for="staff-username" class="field-label">Username</label>
          <input id="staff-username" class="field-input" type="text" placeholder="coordinator" required />
        </div>
        <div class="field-group">
          <label for="staff-password" class="field-label">Password</label>
          <input id="staff-password" class="field-input" type="password" placeholder="Enter password" required />
        </div>
        <button type="submit" class="btn btn-primary">Sign in</button>
        <div id="staff-login-output"></div>
      </form>
    `
  );

  const form = modal.querySelector('#staff-login-form');
  const output = modal.querySelector('#staff-login-output');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const username = modal.querySelector('#staff-username').value.trim();
    const password = modal.querySelector('#staff-password').value;
    output.innerHTML = '';

    try {
      const result = await apiRequest('/api/staff/login', {
        method: 'POST',
        body: JSON.stringify({ username, password })
      });
      output.innerHTML = `
        <div class="status-banner is-visible is-success">
          Signed in as ${escapeHtml(result.staff.fullName)} (${escapeHtml(result.staff.role)}).
        </div>
      `;
    } catch (error) {
      output.innerHTML = `<div class="status-banner is-visible is-error">${escapeHtml(error.message)}</div>`;
    }
  });
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

document.addEventListener('click', (event) => {
  const trigger = event.target.closest('[data-action]');
  if (!trigger) return;

  const action = trigger.getAttribute('data-action');
  if (action === 'open-track-modal') {
    openTrackCaseModal();
  } else if (action === 'open-staff-modal') {
    openStaffLoginModal();
  }
});
