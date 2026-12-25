/** Wrong passwords typed in this browser since the last sign-in that worked. */
export interface Attempts {
  count: number;
  /** No more tries before this time, in milliseconds. */
  until: number;
}

const TRIES = 5;
const MAX_WAIT = 15 * 60_000;

/** Every fifth wrong password in a row starts a wait: 1 minute, then 2, 4, 8 and at most 15. */
export function afterWrongPassword({ count }: Attempts, now: number): Attempts {
  const next = count + 1;
  const wait = next % TRIES === 0 ? Math.min(MAX_WAIT, 60_000 * 2 ** (next / TRIES - 1)) : 0;
  return { count: next, until: now + wait };
}

export function minutesToWait({ until }: Attempts, now: number): number {
  // The limit keeps a clock that was set back from locking someone out for longer.
  return Math.ceil(Math.min(MAX_WAIT, Math.max(0, until - now)) / 60_000);
}
