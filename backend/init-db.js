import { DB_PATH, initDatabase } from './db.js';

initDatabase();
console.log(`Database initialized and seeded at ${DB_PATH}`);
