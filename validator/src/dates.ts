/** Calendar-date helpers shared by the validator and the matcher. */

const DAY_MS = 86_400_000;

export function parseDate(value: unknown): number | undefined {
  if (typeof value !== 'string') return undefined;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return undefined;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const time = Date.UTC(year, month - 1, day);
  const date = new Date(time);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return undefined;
  return time;
}

export function todayUTC(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Whole days from `from` to `to` (both YYYY-MM-DD), or undefined if either is not a date. */
export function daysBetween(from: string, to: string): number | undefined {
  const a = parseDate(from);
  const b = parseDate(to);
  if (a === undefined || b === undefined) return undefined;
  return Math.round((b - a) / DAY_MS);
}

/**
 * The latest calendar year that is not in the future, allowing one day of
 * tolerance for time zones: on 31 December the next year is already accepted.
 */
export function currentYear(today: string): number | undefined {
  const parsed = parseDate(today);
  if (parsed === undefined) return undefined;
  return new Date(parsed + DAY_MS).getUTCFullYear();
}
