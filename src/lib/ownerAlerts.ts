// Built-in Owner Order Alert helpers:
// 1) Web Audio shop-bell chime
// 2) Spoken voice announcement (Web Speech API, active while tab/app is open)
// 3) Browser/OS notifications + Service Worker Background Web Push (works even when Chrome is closed)

export interface OwnerAlertPrefs {
  soundEnabled: boolean;
  voiceEnabled: boolean;
  browserEnabled: boolean;
}

const PREFS_KEY = 'az_owner_alert_prefs_v1';

export function readOwnerAlertPrefs(): OwnerAlertPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { soundEnabled: true, voiceEnabled: true, browserEnabled: true };
    const parsed = JSON.parse(raw) as Partial<OwnerAlertPrefs>;
    return {
      soundEnabled: parsed.soundEnabled !== false,
      voiceEnabled: parsed.voiceEnabled !== false,
      browserEnabled: parsed.browserEnabled !== false,
    };
  } catch {
    return { soundEnabled: true, voiceEnabled: true, browserEnabled: true };
  }
}

export function saveOwnerAlertPrefs(prefs: OwnerAlertPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

export function getBrowserNotificationState(): 'granted' | 'denied' | 'default' | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<
  'granted' | 'denied' | 'default' | 'unsupported'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const res = await Notification.requestPermission();
    return res;
  } catch {
    return Notification.permission;
  }
}

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctor();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function unlockOwnerAlertAudio(): void {
  try {
    getAudioContext();
  } catch {
    // ignore autoplay restriction
  }
}

function scheduleChimeNotes(ctx: AudioContext, variant: 'order' | 'quote' | 'cancel'): void {
  const now = ctx.currentTime + 0.02;
  const notes =
    variant === 'cancel'
      ? [
          { freq: 523.25, start: 0, dur: 0.18, gain: 0.55 },
          { freq: 392.0, start: 0.18, dur: 0.32, gain: 0.55 },
        ]
      : variant === 'quote'
        ? [
            { freq: 587.33, start: 0, dur: 0.18, gain: 0.55 },
            { freq: 880.0, start: 0.18, dur: 0.32, gain: 0.6 },
          ]
        : [
            // Loud, bright double retail shop-bell chime (clear even in a busy kirana shop)
            { freq: 659.25, start: 0, dur: 0.15, gain: 0.65 },
            { freq: 880.0, start: 0.14, dur: 0.15, gain: 0.65 },
            { freq: 1174.66, start: 0.28, dur: 0.38, gain: 0.7 },
            { freq: 659.25, start: 0.78, dur: 0.15, gain: 0.6 },
            { freq: 880.0, start: 0.92, dur: 0.15, gain: 0.65 },
            { freq: 1174.66, start: 1.06, dur: 0.45, gain: 0.7 },
          ];

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-10, now);
  compressor.knee.setValueAtTime(12, now);
  compressor.ratio.setValueAtTime(6, now);
  compressor.connect(ctx.destination);

  for (const note of notes) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = variant === 'cancel' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(note.freq, now + note.start);
    gain.gain.setValueAtTime(0.0001, now + note.start);
    gain.gain.exponentialRampToValueAtTime(note.gain, now + note.start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.dur);
    osc.connect(gain);
    gain.connect(compressor);
    osc.start(now + note.start);
    osc.stop(now + note.start + note.dur + 0.03);
  }
}

export function playOrderAlertChime(variant: 'order' | 'quote' | 'cancel' = 'order'): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => scheduleChimeNotes(ctx, variant))
        .catch(() => {});
    } else {
      scheduleChimeNotes(ctx, variant);
    }

    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(variant === 'order' ? [260, 120, 280, 120, 320] : [180]);
    }
  } catch {
    // ignore Web Audio failures on restricted browsers
  }
}

export function isVoiceAlertSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

export function speakOrderAlert(text: string): boolean {
  if (!isVoiceAlertSupported()) return false;
  const clean = text.trim();
  if (!clean) return false;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const speakNow = () => {
      try {
        const utterance = new SpeechSynthesisUtterance(clean);
        utterance.rate = 0.96;
        utterance.pitch = 1;
        utterance.volume = 1;
        const voices = synth.getVoices();
        const preferred =
          voices.find((v) => v.lang.toLowerCase() === 'en-in') ||
          voices.find((v) => v.lang.toLowerCase().startsWith('en-')) ||
          null;
        if (preferred) {
          utterance.voice = preferred;
          utterance.lang = preferred.lang;
        } else {
          utterance.lang = 'en-IN';
        }
        synth.speak(utterance);
      } catch {
        // ignore speech synthesis errors
      }
    };
    window.setTimeout(speakNow, 60);
    return true;
  } catch {
    return false;
  }
}

export function sendBrowserOrderNotification(
  title: string,
  body: string,
  tag = 'azizco-order-alert',
  onClick?: () => void
): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  // Prefer Service Worker notification when available (required for Android Chrome)
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.ready
      .then((reg) => {
        return reg.showNotification(title, {
          body,
          tag,
          requireInteraction: true,
          silent: false,
          icon: '/favicon-192x192.png',
          badge: '/favicon-48x48.png',
          data: { url: '/owner?tab=orders' },
        });
      })
      .catch(() => {
        try {
          new Notification(title, { body, tag, requireInteraction: true, silent: false, icon: '/favicon-192x192.png' });
        } catch {
          // ignore
        }
      });
    return true;
  }

  try {
    const n = new Notification(title, {
      body,
      tag,
      requireInteraction: true,
      silent: false,
      icon: '/favicon-192x192.png',
    });
    n.onclick = () => {
      try {
        window.focus();
      } catch {
        // ignore focus error
      }
      if (onClick) onClick();
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}

// --- Background Web Push (Service Worker + VAPID) ---

export function isWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export async function registerPushServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null;
  const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  if (window.location.protocol !== 'https:' && !isLocal) return null;
  try {
    const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    return reg;
  } catch {
    return null;
  }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export interface BackgroundPushState {
  supported: boolean;
  serverConfigured: boolean;
  tableReady: boolean;
  subscriptionCount: number;
  subscribed: boolean;
  permission: NotificationPermission | 'unsupported';
  missingVapid?: boolean;
  missingServiceRole?: boolean;
  missingTable?: boolean;
  invalidKey?: boolean;
  permissionDenied?: boolean;
  checkStatus?: number;
  checkError?: string;
}

export async function getBackgroundPushStatus(): Promise<BackgroundPushState> {
  const supported = isWebPushSupported();
  const permission = getBrowserNotificationState();
  if (!supported) {
    return {
      supported: false,
      serverConfigured: false,
      tableReady: false,
      subscriptionCount: 0,
      subscribed: false,
      permission,
    };
  }

  let serverConfigured = false;
  let tableReady = false;
  let subscriptionCount = 0;
  let missingVapid = false;
  let missingServiceRole = false;
  let missingTable = false;
  let invalidKey = false;
  let permissionDenied = false;
  let checkStatus: number | undefined;
  let checkError: string | undefined;
  try {
    const cfgRes = await fetch('/api/push-subscribe', { method: 'GET', cache: 'no-store' });
    if (cfgRes.ok) {
      const cfg = (await cfgRes.json()) as {
        configured?: boolean;
        tableReady?: boolean;
        subscriptionCount?: number;
        missingTable?: boolean;
        invalidKey?: boolean;
        permissionDenied?: boolean;
        checkStatus?: number;
        checkError?: string;
        missing?: { vapid?: boolean; supabaseServiceRole?: boolean };
      };
      serverConfigured = Boolean(cfg?.configured);
      tableReady = Boolean(cfg?.tableReady);
      subscriptionCount = Number(cfg?.subscriptionCount || 0);
      missingVapid = Boolean(cfg?.missing?.vapid);
      missingServiceRole = Boolean(cfg?.missing?.supabaseServiceRole);
      missingTable = Boolean(cfg?.missingTable);
      invalidKey = Boolean(cfg?.invalidKey);
      permissionDenied = Boolean(cfg?.permissionDenied);
      checkStatus = typeof cfg?.checkStatus === 'number' ? cfg.checkStatus : undefined;
      checkError = typeof cfg?.checkError === 'string' ? cfg.checkError : undefined;
    }
  } catch {
    // ignore network check failure
  }

  let browserHasSub = false;
  try {
    const reg = await navigator.serviceWorker.getRegistration('/');
    const existing = await reg?.pushManager.getSubscription();
    browserHasSub = Boolean(existing);
  } catch {
    browserHasSub = false;
  }

  // Only report ACTIVE when the browser subscription, server keys, DB table & saved row all exist
  const subscribed = browserHasSub && serverConfigured && tableReady && subscriptionCount > 0;

  return {
    supported: true,
    serverConfigured,
    tableReady,
    subscriptionCount,
    subscribed,
    permission,
    missingVapid,
    missingServiceRole,
    missingTable,
    invalidKey,
    permissionDenied,
    checkStatus,
    checkError,
  };
}

export async function enableBackgroundPush(
  accessToken: string
): Promise<{ ok: boolean; error?: string; permission?: NotificationPermission | 'unsupported' }> {
  if (!isWebPushSupported()) {
    return { ok: false, error: 'This browser does not support background push alerts.' };
  }

  const perm = await requestBrowserNotificationPermission();
  if (perm !== 'granted') {
    return {
      ok: false,
      permission: perm,
      error:
        perm === 'denied'
          ? 'Notifications are blocked in Chrome. Tap the lock icon in the address bar → Site settings → Notifications → Allow.'
          : 'Please allow notifications when Chrome asks.',
    };
  }

  let publicKey = '';
  try {
    const cfgRes = await fetch('/api/push-subscribe', { method: 'GET', cache: 'no-store' });
    const cfg = (await cfgRes.json().catch(() => ({}))) as {
      configured?: boolean;
      publicKey?: string;
    };
    if (!cfgRes.ok || !cfg.configured || !cfg.publicKey) {
      return {
        ok: false,
        permission: perm,
        error: 'Add VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, and SUPABASE_SERVICE_ROLE_KEY in Vercel first, then redeploy.',
      };
    }
    publicKey = cfg.publicKey;
  } catch {
    return { ok: false, permission: perm, error: 'Could not reach the alert server right now.' };
  }

  let reg = await registerPushServiceWorker();
  if (!reg) {
    return { ok: false, permission: perm, error: 'Could not register the notification worker.' };
  }
  try {
    reg = await navigator.serviceWorker.ready;
  } catch {
    return { ok: false, permission: perm, error: 'Notification worker did not activate in time. Please refresh and try again.' };
  }

  try {
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
    }

    const saveRes = await fetch('/api/push-subscribe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ subscription: sub.toJSON() }),
    });
    const saveData = (await saveRes.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    if (!saveRes.ok || !saveData.ok) {
      return {
        ok: false,
        permission: perm,
        error: saveData.error || 'Could not save this device for background alerts.',
      };
    }
    return { ok: true, permission: perm };
  } catch (err) {
    const detail = err instanceof Error ? err.message : '';
    return {
      ok: false,
      permission: perm,
      error: detail
        ? `Could not enable Chrome push: ${detail}`
        : 'Could not enable Chrome push subscription on this device.',
    };
  }
}

export async function disableBackgroundPush(accessToken: string): Promise<{ ok: boolean }> {
  if (!isWebPushSupported()) return { ok: true };
  try {
    const reg = await navigator.serviceWorker.getRegistration('/');
    const sub = await reg?.pushManager.getSubscription();
    if (!sub) return { ok: true };
    const endpoint = sub.endpoint;
    await sub.unsubscribe().catch(() => {});
    if (accessToken) {
      await fetch('/api/push-subscribe', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ endpoint }),
      }).catch(() => {});
    }
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
