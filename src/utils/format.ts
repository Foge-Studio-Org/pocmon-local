// Currency + date helpers.
//
// The app shows money in the signed-in user's currency, chosen from their
// country. `setActiveCurrency` is called when a user loads (see AppShell); all
// money formatting then uses that currency's symbol. Defaults to INR (₹).

let activeCurrency = 'INR';

/** Set the currency all money formatting uses. Falls back to INR when empty. */
export function setActiveCurrency(code: string | undefined | null): void {
  activeCurrency = code && code.trim() ? code.trim() : 'INR';
}

export function getActiveCurrency(): string {
  return activeCurrency;
}

/** Indian grouping (1,00,000) for INR; standard grouping otherwise. */
function localeFor(code: string): string {
  return code === 'INR' ? 'en-IN' : 'en-US';
}

/** The narrow symbol for a currency code (e.g. ₹, $, €), or the code itself. */
export function currencySymbol(code: string = activeCurrency): string {
  try {
    const parts = new Intl.NumberFormat(localeFor(code), {
      style: 'currency',
      currency: code,
      currencyDisplay: 'narrowSymbol',
    }).formatToParts(0);
    const part = parts.find((p) => p.type === 'currency');
    return part ? part.value : code;
  } catch {
    return code;
  }
}

/**
 * Format a number in the active currency. Whole amounts render without minor
 * units (e.g. ₹1,250 / $1,250); fractional amounts keep two decimals.
 */
export function formatINR(value: number): string {
  if (!Number.isFinite(value)) return `${currencySymbol()}0`;
  const code = activeCurrency;
  const rounded = Math.round(value * 100) / 100;
  const whole = Number.isInteger(rounded);
  try {
    return new Intl.NumberFormat(localeFor(code), {
      style: 'currency',
      currency: code,
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: whole ? 0 : 2,
    }).format(rounded);
  } catch {
    return `${currencySymbol(code)}${rounded}`;
  }
}

const inrNumber = new Intl.NumberFormat('en-IN');

/** Plain grouped number without the currency symbol. */
export function formatNumber(value: number): string {
  return inrNumber.format(value);
}

/** Today's date as an ISO YYYY-MM-DD string in local time. */
export function todayISO(): string {
  return toISODate(new Date());
}

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Parse an ISO date (YYYY-MM-DD) to a local Date at midnight, or null if invalid. */
export function parseISODate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(year, month - 1, day);
  // Reject impossible dates that JS rolled over (e.g. 2026-02-30 → March).
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) {
    return null;
  }
  return d;
}

/** Age in whole years from an ISO date of birth, or null if unparseable/future. */
export function ageFromISO(iso: string): number | null {
  const dob = parseISODate(iso);
  if (!dob) return null;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const beforeBirthday =
    now.getMonth() < dob.getMonth() ||
    (now.getMonth() === dob.getMonth() && now.getDate() < dob.getDate());
  if (beforeBirthday) age -= 1;
  return age < 0 ? null : age;
}

/** Numeric date in dd/mm/yyyy. Falls back to the raw string when unparseable. */
export function formatDate(iso: string): string {
  const d = parseISODate(iso);
  if (!d) return iso;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
}

/** ISO (yyyy-mm-dd) → dd/mm/yyyy for display, or '' when unparseable. */
export function isoToDMY(iso: string): string {
  const d = parseISODate(iso);
  if (!d) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
}

/** dd/mm/yyyy → ISO (yyyy-mm-dd), or null when incomplete/not a real date. */
export function dmyToISO(dmy: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dmy.trim());
  if (!m) return null;
  const day = Number(m[1]);
  const month = Number(m[2]);
  const year = Number(m[3]);
  const d = new Date(year, month - 1, day);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) {
    return null;
  }
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

const monthYear = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' });

/** e.g. "December 2026" — for calendar headers. */
export function formatMonthYear(d: Date): string {
  return monthYear.format(d);
}

const longDate = new Intl.DateTimeFormat('en-IN', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

/** e.g. "Friday, 11 December 2026" — for the selected-day header. */
export function formatLongDate(iso: string): string {
  const d = parseISODate(iso);
  return d ? longDate.format(d) : iso;
}

const weekday = new Intl.DateTimeFormat('en-IN', { weekday: 'short' });
export function weekdayShort(iso: string): string {
  const d = parseISODate(iso);
  return d ? weekday.format(d) : '';
}

/** Whole days between two local dates (b - a), ignoring time-of-day. */
export function daysBetween(a: Date, b: Date): number {
  const start = new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime();
  const end = new Date(b.getFullYear(), b.getMonth(), b.getDate()).getTime();
  return Math.round((end - start) / 86_400_000);
}
