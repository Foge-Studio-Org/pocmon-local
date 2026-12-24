/** Save something as a file on the person's device. */
export function downloadFile(name: string, contents: BlobPart, type: string): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([contents], { type }));
  link.download = name;
  link.click();
  // Safari reads the file after the click, so it must not disappear at once.
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
