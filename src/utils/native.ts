import { useEffect, useRef } from 'react';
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
