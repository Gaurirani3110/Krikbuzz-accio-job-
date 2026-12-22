import express from 'express';
import { User } from '../models/User.js';
import { hashPassword, verifyPassword, signToken } from '../utils/auth.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

function publicUser(u) {
  return { id: String(u._id), email: u.email, name: u.name, role: u.role, points: u.points || 0, avatar: u.avatar || null };
}

router.post('/signup', async (req, res) => {
  try {
    const { email, password, name } = req.body || {};
    if (!email || !password || !name) return res.status(400).json({ detail: 'name, email and password are required' });
    if (String(password).length < 6) return res.status(400).json({ detail: 'Password must be at least 6 characters' });
    const existing = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (existing) return res.status(409).json({ detail: 'Email already registered' });
    const user = await User.create({
      name: String(name).trim(),
      email: String(email).toLowerCase().trim(),
      passwordHash: await hashPassword(password),
      role: 'fan',
      points: 0,
    });
    const token = signToken(user);
    return res.json({ token, user: publicUser(user) });
  } catch (e) {
    return res.status(500).json({ detail: 'Signup failed' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ detail: 'email and password are required' });
    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (!user) return res.status(401).json({ detail: 'Invalid email or password' });
    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) return res.status(401).json({ detail: 'Invalid email or password' });
    const token = signToken(user);
    return res.json({ token, user: publicUser(user) });
  } catch {
    return res.status(500).json({ detail: 'Login failed' });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  return res.json(publicUser(req.user));
});

export default router;
