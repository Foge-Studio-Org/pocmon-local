import { PocmonNative, isNative } from './native';

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** Save something as a file on the person's device. Rejects if it could not be written. */
export async function downloadFile(name: string, contents: BlobPart, type: string): Promise<void> {
  const blob = new Blob([contents], { type });
  if (isNative) {
    await PocmonNative.saveFile({ name, type, data: await toBase64(blob) });
    return;
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  // Safari reads the file after the click, so it must not disappear at once.
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
