import express from 'express';
import { randomUUID } from 'crypto';
import { User } from '../models/User.js';
import { hashPassword, verifyPassword, signToken } from '../utils/auth.js';
import { requireAuth } from '../middleware/auth.js';
import { toPublicUser } from '../utils/public.js';
import { config } from '../config.js';
import { checkRateLimit } from '../services/rateLimit.js';

const router = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/signup', async (req, res) => {
  try {
    const { email, password, name } = req.body || {};
    if (!email || !password || !name) return res.status(400).json({ detail: 'name, email and password are required' });
    const cleanEmail = String(email).toLowerCase().trim();
    const cleanName = String(name).trim();
    if (!EMAIL_RE.test(cleanEmail)) return res.status(400).json({ detail: 'Please provide a valid email' });
    if (cleanName.length < 2 || cleanName.length > 60) return res.status(400).json({ detail: 'Name must be 2 to 60 characters' });
    if (String(password).length < 6) return res.status(400).json({ detail: 'Password must be at least 6 characters' });
    if (String(password).length > 200) return res.status(400).json({ detail: 'Password is too long' });
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) return res.status(409).json({ detail: 'Email already registered' });
    const user = await User.create({
      name: cleanName,
      email: cleanEmail,
      passwordHash: await hashPassword(password),
      role: 'fan', // roles are never taken from the request body
      points: 0,
    });
    const token = signToken(user);
    return res.json({ token, user: toPublicUser(user) });
  } catch (e) {
    if (e?.code === 11000) return res.status(409).json({ detail: 'Email already registered' });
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
    return res.json({ token, user: toPublicUser(user) });
  } catch {
    return res.status(500).json({ detail: 'Login failed' });
  }
});

/**
 * "Join as demo" button: creates a fresh guest fan each click.
 * Guests are normal fans and can never become admin.
 */
router.post('/demo', async (req, res) => {
  try {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const rl = await checkRateLimit(`auth:demo:${ip}`, { limit: 30, windowMs: 60_000 });
    if (!rl.allowed) return res.status(429).json({ detail: 'Too many demo sign-ins. Please wait a moment.' });
    const suffix = randomUUID().replace(/-/g, '').slice(0, 8);
    const email = `guest_${suffix}@demo.krikbuzz.local`;
    const user = await User.create({
      name: `Guest ${suffix.slice(0, 4).toUpperCase()}`,
      email,
      passwordHash: await hashPassword(randomUUID()),
      role: 'fan',
      points: 0,
    });
    const token = signToken(user);
    return res.json({ token, user: toPublicUser(user), guest: true });
  } catch {
    return res.status(500).json({ detail: 'Could not create demo guest' });
  }
});

/** Separate admin demo login for Simulate and Reset controls. */
router.post('/admin-demo', async (req, res) => {
  try {
    const email = (config.adminEmail || 'admin@krikbuzz.local').toLowerCase().trim();
    const password = config.adminPassword || (config.nodeEnv !== 'production' ? 'AdminDemo123!' : '');
    if (!password) {
      return res.status(503).json({ detail: 'Admin demo login is not configured on the server. Set ADMIN_EMAIL and ADMIN_PASSWORD.' });
    }
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({
        name: 'Admin Demo',
        email,
        passwordHash: await hashPassword(password),
        role: 'admin',
        points: 0,
      });
    } else if (user.role !== 'admin') {
      user.role = 'admin';
      await user.save();
    }
    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) return res.status(401).json({ detail: 'Admin demo login failed. Check ADMIN_PASSWORD on the server.' });
    const token = signToken(user);
    return res.json({ token, user: toPublicUser(user) });
  } catch {
    return res.status(500).json({ detail: 'Admin demo login failed' });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  return res.json(toPublicUser(req.user));
});

export default router;
