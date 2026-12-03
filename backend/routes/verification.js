import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { maskEmail, readJsonBody, sendJson, sha256 } from '../utils/http.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_TTL_MINUTES = 10;
const MAX_ATTEMPTS = 5;

function generateOtpCode() {
  return String(crypto.randomInt(100000, 1000000));
}

function getExpiryIso(minutes = OTP_TTL_MINUTES) {
  return new Date(Date.now() + minutes * 60 * 1000).toISOString();
}

export async function handleVerificationRoutes(req, res, pathname) {
  const db = getDb();

  if (req.method === 'POST' && pathname === '/api/verification/send') {
    const body = await readJsonBody(req);
    const registrationNumber = String(body.registrationNumber || '').trim();
    const fullName = String(body.fullName || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const contactNumber = String(body.contactNumber || '').trim();

    if (!registrationNumber || !fullName || !email || !contactNumber) {
      sendJson(res, 400, { error: 'All student detail fields are required.' });
      return true;
    }

    if (!EMAIL_REGEX.test(email)) {
      sendJson(res, 400, { error: 'Please enter a valid email address.' });
      return true;
    }

    const upsertStudent = db.prepare(`
      INSERT INTO students (registration_number, full_name, email, contact_number)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(registration_number) DO UPDATE SET
        full_name = excluded.full_name,
        email = excluded.email,
        contact_number = excluded.contact_number,
        updated_at = datetime('now')
      RETURNING id
    `);

    const studentRow = upsertStudent.get(registrationNumber, fullName, email, contactNumber);
    const sessionId = crypto.randomUUID();
    const code = generateOtpCode();
    const expiresAt = getExpiryIso();

    db.prepare(`
      INSERT INTO verification_sessions (
        id, student_id, registration_number, full_name, email, contact_number, code_hash, expires_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(sessionId, studentRow.id, registrationNumber, fullName, email, contactNumber, sha256(code), expiresAt);

    console.log(`[Student Voice OTP] Verification code for ${email} (${registrationNumber}): ${code}`);

    sendJson(res, 201, {
      sessionId,
      maskedEmail: maskEmail(email),
      expiresAt,
      devCode: process.env.NODE_ENV === 'production' ? undefined : code
    });
    return true;
  }

  if (req.method === 'GET' && pathname.startsWith('/api/verification/session/')) {
    const sessionId = pathname.slice('/api/verification/session/'.length).trim();
    if (!sessionId) {
      sendJson(res, 400, { error: 'Session ID is required.' });
      return true;
    }

    const session = db.prepare(`
      SELECT id, registration_number, full_name, email, contact_number, is_verified, expires_at, verified_at
      FROM verification_sessions
      WHERE id = ?
    `).get(sessionId);

    if (!session) {
      sendJson(res, 404, { error: 'Verification session not found.' });
      return true;
    }

    sendJson(res, 200, {
      sessionId: session.id,
      registrationNumber: session.registration_number,
      fullName: session.full_name,
      email: session.email,
      maskedEmail: maskEmail(session.email),
      contactNumber: session.contact_number,
      isVerified: Boolean(session.is_verified),
      expiresAt: session.expires_at,
      verifiedAt: session.verified_at
    });
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/verification/resend') {
    const body = await readJsonBody(req);
    const sessionId = String(body.sessionId || '').trim();

    if (!sessionId) {
      sendJson(res, 400, { error: 'Session ID is required.' });
      return true;
    }

    const session = db.prepare(`
      SELECT id, email, registration_number
      FROM verification_sessions
      WHERE id = ?
    `).get(sessionId);

    if (!session) {
      sendJson(res, 404, { error: 'Verification session not found.' });
      return true;
    }

    const code = generateOtpCode();
    const expiresAt = getExpiryIso();

    db.prepare(`
      UPDATE verification_sessions
      SET code_hash = ?, attempts = 0, is_verified = 0, verified_at = NULL, expires_at = ?
      WHERE id = ?
    `).run(sha256(code), expiresAt, sessionId);

    console.log(`[Student Voice OTP] Resent code for ${session.email} (${session.registration_number}): ${code}`);

    sendJson(res, 200, {
      sessionId,
      maskedEmail: maskEmail(session.email),
      expiresAt,
      devCode: process.env.NODE_ENV === 'production' ? undefined : code
    });
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/verification/verify') {
    const body = await readJsonBody(req);
    const sessionId = String(body.sessionId || '').trim();
    const code = String(body.code || '').replace(/\s+/g, '');

    if (!sessionId || !code) {
      sendJson(res, 400, { error: 'Please enter the 6-digit verification code.' });
      return true;
    }

    const session = db.prepare(`
      SELECT id, registration_number, full_name, email, code_hash, attempts, is_verified, expires_at
      FROM verification_sessions
      WHERE id = ?
    `).get(sessionId);

    if (!session) {
      sendJson(res, 404, { error: 'Incorrect or expired code? Request a new code and try again.' });
      return true;
    }

    if (session.attempts >= MAX_ATTEMPTS) {
      sendJson(res, 429, { error: 'Too many failed attempts. Request a new code and try again.' });
      return true;
    }

    if (new Date(session.expires_at).getTime() < Date.now()) {
      sendJson(res, 400, { error: 'Incorrect or expired code? Request a new code and try again.' });
      return true;
    }

    if (sha256(code) !== session.code_hash) {
      db.prepare('UPDATE verification_sessions SET attempts = attempts + 1 WHERE id = ?').run(sessionId);
      sendJson(res, 400, { error: 'Incorrect or expired code? Request a new code and try again.' });
      return true;
    }

    db.prepare(`
      UPDATE verification_sessions
      SET is_verified = 1, verified_at = datetime('now')
      WHERE id = ?
    `).run(sessionId);

    sendJson(res, 200, {
      verified: true,
      sessionId: session.id,
      registrationNumber: session.registration_number,
      fullName: session.full_name,
      maskedEmail: maskEmail(session.email)
    });
    return true;
  }

  return false;
}
