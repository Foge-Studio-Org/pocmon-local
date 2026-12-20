// Lightweight, non-cryptographic password hash.
// This app is a local-only student demo with no backend; this simply avoids
// storing passwords as plain text in localStorage. It is NOT real security.

export function hashPassword(password: string): string {
  // FNV-1a 32-bit, salted, rendered as hex. Deterministic and dependency-free.
  const salted = `moneywise::${password}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < salted.length; i += 1) {
    hash ^= salted.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  // Mix once more and output unsigned hex.
  hash = (hash ^ (hash >>> 15)) >>> 0;
  return hash.toString(16).padStart(8, '0');
}

export function verifyPassword(password: string, hash: string | undefined): boolean {
  if (!hash) return false;
  return hashPassword(password) === hash;
}
