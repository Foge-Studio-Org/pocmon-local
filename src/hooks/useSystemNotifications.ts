import { useCallback, useEffect, useRef, useState } from 'react';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { SmartAlert } from '../types';
import { isNative } from '../utils/native';

export type NotifyPermission = 'default' | 'granted' | 'denied' | 'unsupported';

export interface UseSystemNotifications {
  /** Whether this browser exposes the Notification API at all. */
  supported: boolean;
  /** Current permission, or 'unsupported'. */
  permission: NotifyPermission;
  /** Ask the user to allow notifications (must be called from a click). */
  request: () => Promise<void>;
}

// Android's WebView has no Notification API, so the app uses a plugin that has.
const BROWSER_SUPPORTS = !isNative && typeof window !== 'undefined' && 'Notification' in window;
const BASE_URL = (import.meta.env.BASE_URL ?? '/') as string;
const ICON_URL = `${BASE_URL}favicon.png`;

/** Android only tells the app later, so `useSystemNotifications` asks when it opens. */
let nativePermission: NotifyPermission = 'unsupported';

function setNativePermission(display: string): NotifyPermission {
  nativePermission = display === 'granted' || display === 'denied' ? display : 'default';
  return nativePermission;
}

/** Android replaces a notification that has the same number, as browsers do with the same tag. */
function tagNumber(tag: string): number {
  let number = 0;
  for (const char of tag) number = (Math.imul(number, 31) + char.charCodeAt(0)) | 0;
  return number;
}

function currentPermission(): NotifyPermission {
  if (isNative) return nativePermission;
  if (!BROWSER_SUPPORTS) return 'unsupported';
  return Notification.permission as NotifyPermission;
}

// Register the notifications service worker once. showNotification() via the
// registration is what actually surfaces notifications on Android Chrome and
// most reliably elsewhere; the bare Notification constructor is the fallback.
let swRegistration: Promise<ServiceWorkerRegistration | null> | null = null;
function getRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return Promise.resolve(null);
  }
  if (!swRegistration) {
    swRegistration = navigator.serviceWorker
      .register(`${BASE_URL}sw.js`)
      .then(() => navigator.serviceWorker.ready)
      .catch(() => null);
  }
  return swRegistration;
}

/** Core: push one notification to the OS — service worker first, else constructor. */
async function pushSystemNotification(title: string, body: string, tag: string): Promise<void> {
  if (currentPermission() !== 'granted') return;
  if (isNative) {
    await LocalNotifications.schedule({
      notifications: [{ id: tagNumber(tag), title, body, isExactNotification: false }],
    }).catch(() => undefined);
    return;
  }
  const options: NotificationOptions = {
    body,
    tag,
    icon: ICON_URL,
    // Keep it in the notification centre until dismissed so it isn't missed.
    requireInteraction: true,
  };
  try {
    const reg = await getRegistration();
    if (reg && typeof reg.showNotification === 'function') {
      await reg.showNotification(title, options);
      return;
    }
  } catch {
    /* fall through to the constructor */
  }
  try {
    // eslint-disable-next-line no-new
    new Notification(title, options);
  } catch {
    /* Platform refused both paths — nothing more we can do. */
  }
}

/**
 * Fire a system notification for a discrete app event (a transaction, a new
 * target, a broken promise, a streak). Safe to call from anywhere: it is a
 * no-op until the user has granted permission. Every message is prefixed with
 * the app name so it's clear where it came from. Other people can see these on
 * a lock screen, so never put amounts, categories or notes in them.
 */
export function notify(title: string, message: string, tag?: string): void {
  void pushSystemNotification(`Pocmon: ${title}`, message, tag ?? `pocmon-${Date.now()}`);
}

/** Close every open Pocmon notification, so none are left behind after logging out. */
export async function closeNotifications(): Promise<void> {
  if (isNative) {
    await LocalNotifications.removeAllDeliveredNotifications().catch(() => undefined);
    return;
  }
  if (!BROWSER_SUPPORTS) return;
  try {
    const reg = await getRegistration();
    for (const notification of (await reg?.getNotifications()) ?? []) notification.close();
  } catch {
    /* The browser cannot list them, so there is nothing to close. */
  }
}

/** Warm up the service worker so the first notification isn't delayed. */
export function warmUpNotifications(): void {
  if (BROWSER_SUPPORTS) void getRegistration();
}

/**
 * Permission state for system / mobile notifications, plus a request() to ask
 * for it from a click. Any alerts passed in are auto-fired to the notification
 * centre when they newly appear (deduped), so state-derived events like a
 * broken promise or a new streak reach the device on their own. Pass `ready` once
 * the entries have loaded, so alerts that already apply are not taken for new.
 */
export function useSystemNotifications(alerts: SmartAlert[], ready: boolean): UseSystemNotifications {
  const [permission, setPermission] = useState<NotifyPermission>(currentPermission);
  const shownRef = useRef<Set<string>>(new Set());
  const seededRef = useRef(false);

  const fire = useCallback((list: SmartAlert[], force: boolean): void => {
    if (currentPermission() !== 'granted') return;
    for (const alert of list) {
      const key = `${alert.id}:${alert.title}:${alert.message}`;
      if (!force && shownRef.current.has(key)) continue;
      shownRef.current.add(key);
      void pushSystemNotification(`Pocmon: ${alert.title}`, 'Open Pocmon to see the details.', alert.id);
    }
  }, []);

  // Warm up the service worker registration as soon as we can.
  useEffect(() => {
    warmUpNotifications();
    if (isNative) {
      LocalNotifications.checkPermissions()
        .then(({ display }) => setPermission(setNativePermission(display)))
        .catch(() => undefined);
    }
  }, []);

  // When granted, auto-fire genuinely new alerts. On the first granted render,
  // seed the current alerts as "already shown" so a page load isn't a burst.
  useEffect(() => {
    if (permission !== 'granted' || !ready) return;
    if (!seededRef.current) {
      seededRef.current = true;
      for (const alert of alerts) {
        shownRef.current.add(`${alert.id}:${alert.title}:${alert.message}`);
      }
      return;
    }
    fire(alerts, false);
  }, [alerts, permission, ready, fire]);

  const request = useCallback(async (): Promise<void> => {
    if (!BROWSER_SUPPORTS && !isNative) return;
    try {
      const result = isNative
        ? setNativePermission((await LocalNotifications.requestPermissions()).display)
        : await Notification.requestPermission();
      setPermission(result);
      if (result === 'granted') {
        // Confirm it works, and seed so existing alerts don't all re-fire.
        seededRef.current = true;
        notify('Notifications on', "Pocmon alerts will appear here.", 'pocmon-welcome');
        for (const alert of alerts) {
          shownRef.current.add(`${alert.id}:${alert.title}:${alert.message}`);
        }
      }
    } catch {
      setPermission(currentPermission());
    }
  }, [alerts]);

  return { supported: BROWSER_SUPPORTS || isNative, permission, request };
}
