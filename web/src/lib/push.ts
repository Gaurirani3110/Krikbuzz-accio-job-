import { API_BASE, apiRequest } from './api';

const PUSH_ON_KEY = 'kb_push';

export function pushSupported() {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) output[i] = raw.charCodeAt(i);
  return output;
}

function sameApplicationServerKey(subscription: PushSubscription, publicKey: string): boolean {
  try {
    const current = subscription.options?.applicationServerKey;
    if (!current) return false;
    const expected = urlBase64ToUint8Array(publicKey);
    const actual = typeof current === 'string'
      ? urlBase64ToUint8Array(current)
      : new Uint8Array(current as ArrayBuffer);
    return actual.length === expected.length && actual.every((v, i) => v === expected[i]);
  } catch {
    return false;
  }
}

export async function enablePush(token: string | null, publicKey: string) {
  if (!pushSupported()) throw new Error('Push notifications are not supported in this browser.');
  if (!publicKey) throw new Error('Push is not available on the server right now.');
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('Notification permission was not granted.');

  // Wait for the service worker to be active; registration happens in Providers.
  const registration = await Promise.race([
    navigator.serviceWorker.ready,
    new Promise<never>((_, reject) => setTimeout(
      () => reject(new Error('Service worker did not start. Reload the page and try again.')),
      8000
    )),
  ]);

  let subscription = await registration.pushManager.getSubscription();
  // VAPID keys can change when the backend restarts with ephemeral keys.
  // An old subscription signed with different keys will never deliver.
  if (subscription && !sameApplicationServerKey(subscription, publicKey)) {
    await subscription.unsubscribe().catch(() => {});
    subscription = null;
  }
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
  }

  if (token) {
    // Always re-register with the backend (covers backend DB resets too).
    await apiRequest('/api/push/subscribe', {
      method: 'POST',
      token,
      body: subscription.toJSON(),
    });
  }
  try { window.localStorage.setItem(PUSH_ON_KEY, 'on'); } catch { /* ignore */ }
  return subscription;
}

/** Re-sync an existing opt-in after auth/push status load or a backend restart. */
export async function syncPush(token: string | null, publicKey: string) {
  if (!pushSupported() || !publicKey || !token) return;
  let optIn = false;
  try { optIn = window.localStorage.getItem(PUSH_ON_KEY) === 'on'; } catch { /* ignore */ }
  if (!optIn || Notification.permission !== 'granted') return;
  try {
    await enablePush(token, publicKey);
  } catch { /* non-fatal; user can retry from Profile */ }
}

export async function disablePush(token: string | null) {
  try { window.localStorage.setItem(PUSH_ON_KEY, 'off'); } catch { /* ignore */ }
  if (!pushSupported()) return;
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) return;
  if (token) {
    await apiRequest('/api/push/subscribe', {
      method: 'DELETE',
      token,
      body: { endpoint: subscription.endpoint },
    }).catch(() => {});
  }
  await subscription.unsubscribe().catch(() => {});
}

export { API_BASE };
