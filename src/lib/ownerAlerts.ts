// Built-in Owner Order Alert helpers: Web Audio shop-bell chime + Browser/OS Notifications
// Zero external audio dependencies — works instantly on desktop and mobile browsers.

export interface OwnerAlertPrefs {
  soundEnabled: boolean;
  browserEnabled: boolean;
}

const PREFS_KEY = 'az_owner_alert_prefs_v1';

export function readOwnerAlertPrefs(): OwnerAlertPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { soundEnabled: true, browserEnabled: true };
    const parsed = JSON.parse(raw) as Partial<OwnerAlertPrefs>;
    return {
      soundEnabled: parsed.soundEnabled !== false,
      browserEnabled: parsed.browserEnabled !== false,
    };
  } catch {
    return { soundEnabled: true, browserEnabled: true };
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

export function playOrderAlertChime(variant: 'order' | 'quote' | 'cancel' = 'order'): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes =
      variant === 'cancel'
        ? [
            { freq: 523.25, start: 0, dur: 0.16, gain: 0.18 },
            { freq: 392.0, start: 0.18, dur: 0.28, gain: 0.18 },
          ]
        : variant === 'quote'
          ? [
              { freq: 587.33, start: 0, dur: 0.15, gain: 0.18 },
              { freq: 783.99, start: 0.16, dur: 0.26, gain: 0.2 },
            ]
          : [
              // Bright 3-note retail shop bell chime (audible even in a busy store)
              { freq: 659.25, start: 0, dur: 0.14, gain: 0.22 },
              { freq: 880.0, start: 0.14, dur: 0.14, gain: 0.22 },
              { freq: 1174.66, start: 0.28, dur: 0.34, gain: 0.24 },
              { freq: 880.0, start: 0.68, dur: 0.14, gain: 0.18 },
              { freq: 1174.66, start: 0.82, dur: 0.38, gain: 0.22 },
            ];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = variant === 'cancel' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(note.freq, now + note.start);
      gain.gain.setValueAtTime(0.0001, now + note.start);
      gain.gain.exponentialRampToValueAtTime(note.gain, now + note.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + note.start);
      osc.stop(now + note.start + note.dur + 0.02);
    }

    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(variant === 'order' ? [180, 90, 220] : [140]);
    }
  } catch {
    // ignore Web Audio failures on restricted browsers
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
  try {
    const n = new Notification(title, {
      body,
      tag,
      requireInteraction: true,
      icon: '/favicon.ico',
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
