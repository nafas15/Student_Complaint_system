import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

export const ROOT_DIR = path.resolve(__dirname, '..');
export const DB_PATH = process.env.DB_PATH || path.join(ROOT_DIR, 'database', 'student_voice.db');
const SCHEMA_PATH = path.join(ROOT_DIR, 'database', 'schema.sql');
const SEED_PATH = path.join(ROOT_DIR, 'database', 'seed.sql');

let dbInstance = null;

export function getDb() {
  if (!dbInstance) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    dbInstance = new DatabaseSync(DB_PATH);
    dbInstance.exec('PRAGMA foreign_keys = ON;');
  }
  return dbInstance;
}

export function initDatabase() {
  const db = getDb();
  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  const seedSql = fs.readFileSync(SEED_PATH, 'utf8');
  db.exec(schemaSql);
  db.exec(seedSql);
  return db;
}
