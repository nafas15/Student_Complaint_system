import { getDb } from '../db.js';
import { readJsonBody, sendJson, sha256 } from '../utils/http.js';

export async function handleCasesAndStaffRoutes(req, res, pathname, searchParams) {
  const db = getDb();

  if (req.method === 'GET' && pathname === '/api/cases/track') {
    const ref = String(searchParams.get('ref') || '').trim().toUpperCase();
    if (!ref) {
      sendJson(res, 400, { error: 'Please provide a case reference number (e.g. SV-2026-001).' });
      return true;
    }

    const row = db.prepare(`
      SELECT case_reference, category, title, description, status, created_at, updated_at
      FROM cases
      WHERE UPPER(case_reference) = ?
    `).get(ref);

    if (!row) {
      sendJson(res, 404, { error: `No case found with reference "${ref}".` });
      return true;
    }

    sendJson(res, 200, { caseItem: row });
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/staff/login') {
    const body = await readJsonBody(req);
    const username = String(body.username || '').trim();
    const password = String(body.password || '');

    if (!username || !password) {
      sendJson(res, 400, { error: 'Username and password are required.' });
      return true;
    }

    const user = db.prepare(`
      SELECT id, username, full_name, role, password_hash
      FROM staff_users
      WHERE username = ?
    `).get(username);

    if (!user || user.password_hash !== sha256(password)) {
      sendJson(res, 401, { error: 'Invalid staff credentials.' });
      return true;
    }

    sendJson(res, 200, {
      authenticated: true,
      staff: {
        id: user.id,
        username: user.username,
        fullName: user.full_name,
        role: user.role
      }
    });
    return true;
  }

  return false;
}
