import { config } from '../config.js';
import db from '../db.js';
import { hashPassword } from '../auth.js';

// Creates (or updates) the default admin account from the .env values.
const email = config.admin.email.toLowerCase().trim();
const existing = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

if (existing) {
  db.prepare('UPDATE users SET name = ?, password_hash = ?, role = ?, active = 1 WHERE id = ?').run(
    config.admin.name,
    hashPassword(config.admin.password),
    'admin',
    existing.id
  );
  console.log(`Updated existing admin account: ${email}`);
} else {
  db.prepare(
    'INSERT INTO users (name, email, password_hash, role, active) VALUES (?, ?, ?, ?, 1)'
  ).run(config.admin.name, email, hashPassword(config.admin.password), 'admin');
  console.log(`Created admin account: ${email}`);
}

console.log('Password is taken from ADMIN_PASSWORD in your .env file.');
process.exit(0);
