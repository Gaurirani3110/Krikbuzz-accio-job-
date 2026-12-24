import express from 'express';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { PushSubscription } from '../models/PushSubscription.js';
import { isPushConfigured, getVapidPublicKey, sendTestPush } from '../services/pushService.js';

const router = express.Router();

router.get('/push/status', (req, res) => {
  res.json({ configured: isPushConfigured(), publicKey: getVapidPublicKey() });
});

router.post('/push/subscribe', requireAuth, async (req, res) => {
  try {
    const { endpoint, keys } = req.body || {};
    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      return res.status(400).json({ detail: 'A valid push subscription is required' });
    }
    await PushSubscription.updateOne(
      { endpoint },
      { $set: { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth }, userId: req.user._id } },
      { upsert: true }
    );
    return res.status(201).json({ ok: true });
  } catch {
    return res.status(500).json({ detail: 'Could not save push subscription' });
  }
});

router.delete('/push/subscribe', requireAuth, async (req, res) => {
  const endpoint = String(req.body?.endpoint || '');
  if (!endpoint) return res.status(400).json({ detail: 'endpoint is required' });
  await PushSubscription.deleteOne({ endpoint });
  return res.json({ ok: true });
});

router.post('/push/test', requireAuth, requireAdmin, async (req, res) => {
  const result = await sendTestPush();
  if (!result.configured) return res.status(503).json({ detail: 'Push is not available on this server right now.', ...result });
  return res.json({ ok: true, ...result });
});

export default router;
