import { apiRequest, createModal, escapeHtml } from './app.js';

document.querySelectorAll('.guideline-lang-btn').forEach((button) => {
  button.addEventListener('click', async () => {
    const lang = button.getAttribute('data-lang');
    try {
      const { guideline } = await apiRequest(`/api/guidelines?lang=${encodeURIComponent(lang)}`);
      createModal(
        guideline.title,
        `<p class="modal-body-text">${escapeHtml(guideline.content)}</p>`
      );
    } catch (error) {
      createModal(
        'User guidelines',
        `<div class="status-banner is-visible is-error">${escapeHtml(error.message)}</div>`
      );
    }
  });
});
