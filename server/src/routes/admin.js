import express from 'express';
import db from '../db.js';
import { requireAuth, requireAdmin, publicUser, hashPassword } from '../auth.js';

const router = express.Router();

router.use(requireAuth, requireAdmin);

// List all users
router.get('/users', (req, res) => {
  const users = db.prepare('SELECT * FROM users ORDER BY created_at DESC').all();
  res.json({ users: users.map(publicUser) });
});

// Create a user (optionally as admin)
router.post('/users', (req, res) => {
  const { name, email, password, role } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email and password are required' });
  }
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(String(email).toLowerCase());
  if (existing) return res.status(409).json({ error: 'Email already registered' });

  const info = db
    .prepare('INSERT INTO users (name, email, password_hash, role, active) VALUES (?, ?, ?, ?, 1)')
    .run(
      name.trim(),
      String(email).toLowerCase().trim(),
      hashPassword(password),
      role === 'admin' ? 'admin' : 'user'
    );
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ user: publicUser(user) });
});

// Update role / active status
router.patch('/users/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const { role, active } = req.body || {};

  // Prevent an admin from locking themselves out
  if (user.id === req.user.id) {
    if (role && role !== 'admin') {
      return res.status(400).json({ error: 'You cannot remove your own admin role' });
    }
    if (active === false || active === 0) {
      return res.status(400).json({ error: 'You cannot deactivate your own account' });
    }
  }

  const newRole = role === 'admin' || role === 'user' ? role : user.role;
  const newActive = typeof active === 'boolean' ? (active ? 1 : 0) : user.active;

  db.prepare('UPDATE users SET role = ?, active = ? WHERE id = ?').run(newRole, newActive, id);
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  res.json({ user: publicUser(updated) });
});

// Reset a user's password
router.post('/users/:id/password', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { password } = req.body || {};
  if (!password || String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(password), id);
  res.json({ ok: true });
});

// Delete a user
router.delete('/users/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (id === req.user.id) {
    return res.status(400).json({ error: 'You cannot delete your own account' });
  }
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  res.json({ ok: true });
});

export default router;
