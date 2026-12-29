import { useEffect, useSyncExternalStore } from 'react';
import { showsBanner } from '../utils/banner';
import { PocmonNative, hasUnsaved, isNative, onUnsavedChange } from '../utils/native';

/** Every pop-up, sheet and notice has this role, so a new one hides the ad without being added here. */
const dialogOpen = (): boolean => document.querySelector('[role="dialog"]') !== null;

function onDialogChange(onChange: () => void): () => void {
  if (!isNative) return () => undefined;
  const observer = new MutationObserver(onChange);
  observer.observe(document.body, { childList: true, subtree: true });
  return () => observer.disconnect();
}

function onNetworkChange(onChange: () => void): () => void {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

/** Show or hide the Android app's one ad to suit what is on screen. The website has no ad. */
export function useBannerAdVisibility(now: { screen: string; covered: boolean; keyboardOpen: boolean }): void {
  const visible = showsBanner({
    ...now,
    dialogOpen: useSyncExternalStore(onDialogChange, dialogOpen),
    unsaved: useSyncExternalStore(onUnsavedChange, hasUnsaved),
    online: useSyncExternalStore(onNetworkChange, () => navigator.onLine),
  });
  useEffect(() => {
    if (!isNative || !visible) return;
    void PocmonNative.setBanner({ visible: true });
    return () => void PocmonNative.setBanner({ visible: false });
  }, [visible]);
}
