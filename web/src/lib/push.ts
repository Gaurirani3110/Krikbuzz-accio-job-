import { API_BASE, apiRequest } from './api';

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

export async function enablePush(token: string | null, publicKey: string) {
  if (!pushSupported()) throw new Error('Push notifications are not supported in this browser.');
  if (!publicKey) throw new Error('Push is not available on the server right now.');
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('Notification permission was not granted.');
  const registration = await navigator.serviceWorker.ready;
  const existing = await registration.pushManager.getSubscription();
  const subscription = existing || await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(publicKey),
  });
  if (token) {
    await apiRequest('/api/push/subscribe', {
      method: 'POST',
      token,
      body: subscription.toJSON(),
    });
  }
  try { window.localStorage.setItem('kb_push', 'on'); } catch { /* ignore */ }
  return subscription;
}

export async function disablePush(token: string | null) {
  try { window.localStorage.setItem('kb_push', 'off'); } catch { /* ignore */ }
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
