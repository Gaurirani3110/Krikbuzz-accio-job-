import webpush from 'web-push';
import { config } from '../config.js';
import { PushSubscription } from '../models/PushSubscription.js';

let configured = false;
let generated = null;

function resolveVapid() {
  if (config.vapidPublicKey && config.vapidPrivateKey) {
    return { publicKey: config.vapidPublicKey, privateKey: config.vapidPrivateKey, subject: config.vapidSubject || 'mailto:admin@example.com' };
  }
  // Local/demo convenience: generate ephemeral keys so push works without manual setup.
  // In production set VAPID_PUBLIC_KEY/PRIVATE_KEY/SUBJECT so subscriptions survive restarts.
  if (!generated) {
    try {
      generated = webpush.generateVAPIDKeys();
      console.warn('[push] VAPID keys not set; generated ephemeral keys for this process. Set VAPID_PUBLIC_KEY/PRIVATE_KEY for production.');
    } catch (e) {
      console.warn('[push] Could not generate VAPID keys', e?.message || e);
      generated = null;
    }
  }
  if (!generated) return null;
  return { publicKey: generated.publicKey, privateKey: generated.privateKey, subject: config.vapidSubject || 'mailto:admin@example.com' };
}

export function getVapidPublicKey() {
  return resolveVapid()?.publicKey || null;
}

export function isPushConfigured() {
  return Boolean(resolveVapid());
}

function configurePush() {
  if (configured) return isPushConfigured();
  const v = resolveVapid();
  if (!v) return false;
  webpush.setVapidDetails(v.subject, v.publicKey, v.privateKey);
  configured = true;
  return true;
}

async function sendToSubscriptions(subs, payload) {
  if (!configurePush() || !subs.length) return { sent: 0, failed: 0, configured: isPushConfigured() };
  const body = JSON.stringify(payload);
  let sent = 0;
  let failed = 0;
  await Promise.allSettled(subs.map(async (sub) => {
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } },
        body,
        { TTL: 120, urgency: 'high' }
      );
      sent += 1;
    } catch (e) {
      failed += 1;
      console.warn('[push] delivery failed:', e?.statusCode || '', e?.message || e);
      // 404/410 = expired subscription; 400/401 often means keys changed
      // (e.g. ephemeral VAPID keys after a backend restart). Drop so the
      // client can re-subscribe with the current public key.
      if ([400, 401, 404, 410].includes(e?.statusCode)) {
        await PushSubscription.deleteOne({ endpoint: sub.endpoint }).catch(() => {});
      }
    }
  }));
  return { sent, failed, configured: true };
}

export async function sendWicketPush(matchId, ball) {
  if (!isPushConfigured()) return { sent: 0, failed: 0, configured: false };
  try {
    const subs = await PushSubscription.find({}).lean();
    if (!subs.length) return { sent: 0, failed: 0, configured: true };
    const score = ball.scoreAfter || {};
    const title = `WICKET! ${ball.battingTeam || ''} ${score.runs ?? ''}/${score.wickets ?? ''}`.trim();
    const body = `${ball.striker || 'Batter'} is out (${ball.wicketType || 'out'}) to ${ball.bowler || 'bowler'} at ${score.overs ?? ''} overs.`;
    return await sendToSubscriptions(subs, {
      title, body, matchId, seq: ball.seq, url: '/', tag: `wicket-${matchId}-${ball.seq}`,
    });
  } catch (e) {
    console.error('[push] wicket notify failed:', e.message);
    return { sent: 0, failed: 0, configured: true };
  }
}

export async function sendTestPush() {
  if (!isPushConfigured()) return { sent: 0, failed: 0, configured: false };
  const subs = await PushSubscription.find({}).lean();
  const res = await sendToSubscriptions(subs, {
    title: 'Krikbuzz Live', body: 'Test wicket alert. Push notifications are working.', matchId: 'demo', url: '/', tag: 'test',
  });
  return { ...res, configured: true };
}
