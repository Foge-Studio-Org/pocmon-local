// Passwords for email accounts are stored as a salted PBKDF2 hash:
// "pbkdf2$<iterations>$<salt hex>$<hash hex>". A record made from the old checksum
// starts with "wrapped$" instead, until the next sign-in replaces it.

const ITERATIONS = 600_000;

const toHex = (bytes: Uint8Array): string =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

const fromHex = (hex: string): BufferSource =>
  Uint8Array.from(hex.match(/../g) ?? [], (pair) => parseInt(pair, 16));

async function derive(password: string, salt: BufferSource, iterations: number): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    key,
    256,
  );
  return toHex(new Uint8Array(bits));
}

/** The old 32-bit checksum, kept to check older records before upgrading them. */
function legacyHash(password: string): string {
  const salted = `moneywise::${password}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < salted.length; i += 1) {
    hash ^= salted.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  hash = (hash ^ (hash >>> 15)) >>> 0;
  return hash.toString(16).padStart(8, '0');
}

export function isLegacyHash(stored: string | undefined): boolean {
  return stored !== undefined && !stored.startsWith('pbkdf2$');
}

/** Protect an old checksum without knowing the password. Other records are returned unchanged. */
export async function wrapLegacyHash(stored: string): Promise<string> {
  if (stored.includes('$')) return stored;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `wrapped$${ITERATIONS}$${toHex(salt)}$${await derive(stored, salt, ITERATIONS)}`;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${ITERATIONS}$${toHex(salt)}$${await derive(password, salt, ITERATIONS)}`;
}

export async function verifyPassword(
  password: string,
  stored: string | undefined,
): Promise<boolean> {
  if (!stored) return false;
  if (!stored.includes('$')) return legacyHash(password) === stored;
  const [scheme, iterations, salt, hash] = stored.split('$');
  const secret = scheme === 'wrapped' ? legacyHash(password) : password;
  return (await derive(secret, fromHex(salt), Number(iterations))) === hash;
}
