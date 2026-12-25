import assert from 'node:assert/strict';
import test from 'node:test';

const { keepStorage } = await import('../src/utils/keepStorage.ts');

/** Start the app as Android does: a WebView that may have lost changes, and the copy on disk. */
async function open(webView, disk) {
  globalThis.Storage = class {
    items = new Map(Object.entries(webView));
    getItem(key) { return this.items.get(key) ?? null; }
    setItem(key, value) { this.items.set(key, String(value)); }
    removeItem(key) { this.items.delete(key); }
    clear() { this.items.clear(); }
  };
  globalThis.localStorage = new Storage();
  await keepStorage({
    loadStorage: async () => ({ items: { ...disk } }),
    store: async ({ key, value }) => {
      if (value === undefined) delete disk[key];
      else disk[key] = value;
    },
  });
}

test('changes the WebView lost come back, and removed keys stay removed', async () => {
  const disk = {};
  await open({}, disk);
  localStorage.setItem('data', 'new');
  localStorage.setItem('session', 'asha');
  localStorage.removeItem('session');
  await open({ data: 'old', session: 'asha' }, disk);
  assert.equal(localStorage.getItem('data'), 'new');
  assert.equal(localStorage.getItem('session'), null);
});

test('other storage is not copied, and a disk that cannot be read changes nothing', async () => {
  const disk = {};
  await open({}, disk);
  new Storage().setItem('intro', '1');
  assert.deepEqual(disk, {});
  globalThis.localStorage = new Storage();
  localStorage.setItem('data', 'kept');
  await keepStorage({ loadStorage: async () => { throw new Error('no disk'); }, store: async () => {} });
  assert.equal(localStorage.getItem('data'), 'kept');
});
