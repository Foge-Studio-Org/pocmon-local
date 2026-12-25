/** Storage that is on disk by the time a call finishes. */
export interface DiskStorage {
  loadStorage(): Promise<{ items: Record<string, string> }>;
  /** Without a value, removes the key. */
  store(entry: { key: string; value?: string }): Promise<void>;
}

/**
 * Android's WebView can hold localStorage changes in memory for minutes, and loses them if the
 * app is closed. So keep a second copy on disk, and start from that copy. Call before the app
 * reads anything.
 */
export async function keepStorage(disk: DiskStorage): Promise<void> {
  try {
    const saved = Object.entries((await disk.loadStorage()).items);
    if (saved.length > 0) {
      localStorage.clear();
      for (const [key, value] of saved) localStorage.setItem(key, value);
    }
  } catch {
    /* Start from what the WebView has. */
  }

  // On the prototype, because assigning to localStorage.setItem would save an item with that name.
  const { setItem, removeItem } = Storage.prototype;
  Storage.prototype.setItem = function (key, value) {
    setItem.call(this, key, value);
    if (this === localStorage) disk.store({ key, value: String(value) }).catch(() => undefined);
  };
  Storage.prototype.removeItem = function (key) {
    removeItem.call(this, key);
    if (this === localStorage) disk.store({ key }).catch(() => undefined);
  };
}
