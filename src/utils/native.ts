import { useEffect, useRef, useState } from 'react';
import { App } from '@capacitor/app';
import { Capacitor, SystemBars, SystemBarsStyle, registerPlugin } from '@capacitor/core';
import type { DiskStorage } from './keepStorage';

/** Whether this is the Android app, not the website. */
export const isNative = Capacitor.isNativePlatform();

/** What holds the person's data, for messages: "saved in this browser" or "saved in this app". */
export const HERE = isNative ? 'app' : 'browser';

/** Written in android/app/src/main/java/com/fogestudio/pocmon/PocmonPlugin.java. */
export const PocmonNative = registerPlugin<DiskStorage & {
  /** `data` is base64. `saved` is false if the person closed the file screen. */
  saveFile(file: { name: string; type: string; data: string }): Promise<{ saved: boolean }>;
  googleIdToken(options: { clientId: string }): Promise<{ idToken: string }>;
  setBackground(options: { color: string }): Promise<void>;
  setBanner(options: { visible: boolean }): Promise<void>;
}>('Pocmon');

/** Match the status and navigation bars to the app's theme. The colours are --surface-rgb in index.css. */
export async function matchSystemBars(dark: boolean): Promise<void> {
  if (!isNative) return;
  // SystemBars also changes the background, so ours has to come second.
  await SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light });
  await PocmonNative.setBackground({ color: dark ? '#071230' : '#ffffff' });
}

// The newest screen is last, and only it hears the back button.
const backHandlers: (() => void)[] = [];

/** Leave the app with the back button, as the Home button does. */
export const leaveApp = (): void => void App.minimizeApp();

if (isNative) void App.addListener('backButton', () => (backHandlers.at(-1) ?? leaveApp)());

/** Handle Android's back button while this component is on screen. */
export function useBackButton(onBack: () => void): void {
  const latest = useRef(onBack);
  latest.current = onBack;
  useEffect(() => {
    const handler = (): void => latest.current();
    backHandlers.push(handler);
    return () => void backHandlers.splice(backHandlers.indexOf(handler), 1);
  }, []);
}

let unsavedForms = 0;
const unsavedListeners = new Set<() => void>();
export const hasUnsaved = (): boolean => unsavedForms > 0;

export function onUnsavedChange(onChange: () => void): () => void {
  unsavedListeners.add(onChange);
  return () => void unsavedListeners.delete(onChange);
}

function countUnsaved(change: 1 | -1): void {
  unsavedForms += change;
  unsavedListeners.forEach((onChange) => onChange());
}

/** While a form holds something unsaved, Android's back button asks before it does what it did without the form. */
export function useUnsavedGuard(unsaved: boolean): void {
  useEffect(() => {
    if (!unsaved) return;
    const handler = (): void => {
      if (window.confirm('Go back without saving what you typed?')) (backHandlers[backHandlers.indexOf(handler) - 1] ?? leaveApp)();
    };
    backHandlers.push(handler);
    countUnsaved(1);
    return () => {
      backHandlers.splice(backHandlers.indexOf(handler), 1);
      countUnsaved(-1);
    };
  }, [unsaved]);
}

/** Whether a touch keyboard is taking up part of the page. Browsers do not say so: the page only gets shorter while a field has focus. */
export function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!window.matchMedia('(pointer: coarse)').matches) return;
    let width = window.innerWidth;
    let tallest = window.innerHeight;
    const onResize = (): void => {
      // Turning the phone changes both, so start again from the new height.
      if (window.innerWidth !== width) tallest = 0;
      width = window.innerWidth;
      tallest = Math.max(tallest, window.innerHeight);
      setOpen(tallest - window.innerHeight > 150 && Boolean(document.activeElement?.matches('input, textarea')));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return open;
}
