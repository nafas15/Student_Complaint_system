import { getDb } from '../db.js';
import { sendJson } from '../utils/http.js';

export function handleGuidelinesRoutes(req, res, pathname, searchParams) {
  if (req.method !== 'GET' || pathname !== '/api/guidelines') {
    return false;
  }

  const db = getDb();
  const lang = searchParams.get('lang');

  if (lang) {
    const row = db.prepare(`
      SELECT lang_code, label, title, content
      FROM guidelines
      WHERE lang_code = ?
    `).get(lang);

    if (!row) {
      sendJson(res, 404, { error: 'Guideline language not found.' });
      return true;
    }

    sendJson(res, 200, { guideline: row });
    return true;
  }

  const rows = db.prepare(`
    SELECT lang_code, label, title, content
    FROM guidelines
    ORDER BY id ASC
  `).all();

  sendJson(res, 200, { guidelines: rows });
  return true;
}
