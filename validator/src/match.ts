/**
 * Compare a founder's round against one validated profile.
 *
 * The comparison follows section 9 of the specification. Every finding names
 * the published fields it rests on, and there is deliberately no overall
 * score: a number would suggest a precision the published data cannot support.
 *
 * A finding is one of:
 *
 *   match     the published criterion covers what the founder asked for
 *   conflict  the published criterion rules it out
 *   confirm   the profile does not settle the question; a person has to ask
 */

import { geographyName, isKnownCountry, isRegionCode, regionContains } from './regions.ts';
import { daysBetween, todayUTC } from './dates.ts';
import { DEAL_TYPE_LABELS, RECOMMENDED_SECTORS, STAGE_LABELS, STALE_AFTER_DAYS, type DealType, type Profile, type Stage } from './vocab.ts';

export type Outcome = 'match' | 'conflict' | 'confirm';

export interface FounderQuery {
  /** The stage of the round being raised. */
  stage: Stage;
  /** ISO 3166-1 alpha-2 code of the country the company is headquartered in. */
  country: string;
  /** Sector slugs describing the company. Omit to skip the sector comparison. */
  sectors?: string[];
  /**
   * The amount the founder wants from this one investor, in whole currency
   * units. This is a single check, not the size of the round.
   */
  check: { amount: number; currency: string };
  /** The kind of deal the founder is seeking. Omit to skip the comparison. */
  dealType?: DealType;
  /** The company's annual revenue, in whole currency units. Omit to skip the comparison. */
  revenue?: { amount: number; currency: string };
  /** Today's date as YYYY-MM-DD. Defaults to the current UTC date. */
  today?: string;
}

export interface Evidence {
  /** Dotted path of the published field, such as `check.max`. */
  path: string;
  /** The published value, or undefined when the field is absent. */
  value: unknown;
}

export interface Finding {
  criterion: 'status' | 'stage' | 'sector' | 'geography' | 'deal' | 'check' | 'revenue' | 'exclusions' | 'freshness';
  label: string;
  outcome: Outcome;
  summary: string;
  evidence: Evidence[];
}

export interface Approach {
  summary: string;
  url?: string;
  evidence: Evidence[];
}

export interface MatchReport {
  findings: Finding[];
  approach: Approach;
  counts: Record<Outcome, number>;
}

const RECOMMENDED: ReadonlySet<string> = new Set(RECOMMENDED_SECTORS);

function money(amount: number, currency: string): string {
  return `${currency} ${amount.toLocaleString('en-US')}`;
}

function statusFinding(profile: Profile): Finding {
  const evidence = [{ path: 'status', value: profile.status }];
  const base = { criterion: 'status' as const, label: 'Investing now', evidence };
  if (profile.status === 'active') {
    return { ...base, outcome: 'match', summary: 'The investor states that it is making new investments.' };
  }
  if (profile.status === 'paused') {
    return { ...base, outcome: 'conflict', summary: 'The investor states that it has paused new investments.' };
  }
  return { ...base, outcome: 'conflict', summary: 'The investor states that it is no longer making new investments.' };
}

function stageFinding(profile: Profile, query: FounderQuery): Finding {
  const evidence = [{ path: 'stages', value: profile.stages }];
  const base = { criterion: 'stage' as const, label: 'Stage', evidence };
  const wanted = STAGE_LABELS[query.stage];
  if (profile.stages === undefined) {
    return { ...base, outcome: 'confirm', summary: 'The profile does not state which stages the investor backs.' };
  }
  if (profile.stages === 'any') {
    return { ...base, outcome: 'match', summary: 'The investor states that it invests at any stage.' };
  }
  if (profile.stages.includes(query.stage)) {
    return { ...base, outcome: 'match', summary: `${wanted} is one of the published stages.` };
  }
  return { ...base, outcome: 'conflict', summary: `${wanted} is not one of the published stages.` };
}

function sectorFinding(profile: Profile, query: FounderQuery): Finding | undefined {
  if (!query.sectors || query.sectors.length === 0) return undefined;
  const evidence = [{ path: 'sectors', value: profile.sectors }];
  const base = { criterion: 'sector' as const, label: 'Sector', evidence };
  if (profile.sectors === undefined) {
    return { ...base, outcome: 'confirm', summary: 'The profile does not state which sectors the investor backs.' };
  }
  if (profile.sectors === 'any') {
    return { ...base, outcome: 'match', summary: 'The investor states that it invests in any sector.' };
  }
  const published = profile.sectors;
  const shared = query.sectors.filter((sector) => published.includes(sector));
  if (shared.length > 0) {
    return { ...base, outcome: 'match', summary: `Published sectors include ${shared.join(', ')}.` };
  }
  const allRecognised = [...published, ...query.sectors].every((sector) => RECOMMENDED.has(sector));
  if (!allRecognised) {
    return {
      ...base,
      outcome: 'confirm',
      summary: 'None of the published sectors is an exact match, and some are outside the recommended vocabulary, so they may overlap.',
    };
  }
  return { ...base, outcome: 'conflict', summary: `None of the published sectors is ${query.sectors.join(' or ')}.` };
}

function geographyFinding(profile: Profile, query: FounderQuery): Finding {
  const evidence = [{ path: 'geography', value: profile.geography }];
  const base = { criterion: 'geography' as const, label: 'Geography', evidence };
  const country = geographyName(query.country);
  if (profile.geography === undefined) {
    return { ...base, outcome: 'confirm', summary: 'The profile does not state where the investor invests.' };
  }
  if (profile.geography === 'any') {
    return { ...base, outcome: 'match', summary: 'The investor states that it invests anywhere.' };
  }
  if (!isKnownCountry(query.country)) {
    return { ...base, outcome: 'confirm', summary: `"${query.country}" is not a recognised country code.` };
  }
  if (profile.geography.includes(query.country)) {
    return { ...base, outcome: 'match', summary: `${country} is listed.` };
  }
  const region = profile.geography.find((code) => isRegionCode(code) && regionContains(code, query.country));
  if (region) {
    return { ...base, outcome: 'match', summary: `${country} is in ${geographyName(region)} (region ${region}), which is listed.` };
  }
  if (profile.geography.some((code) => !isRegionCode(code) && !isKnownCountry(code))) {
    return { ...base, outcome: 'confirm', summary: `${country} is not listed, but the profile contains a code that is not recognised.` };
  }
  return { ...base, outcome: 'conflict', summary: `${country} is not listed and is not in a listed region.` };
}

function checkFinding(profile: Profile, query: FounderQuery): Finding {
  const base = { criterion: 'check' as const, label: 'Check size' };
  const { check } = profile;
  if (check === undefined) {
    return {
      ...base,
      outcome: 'confirm',
      summary: 'The profile does not state a check size.',
      evidence: [{ path: 'check', value: undefined }],
    };
  }
  const evidence: Evidence[] = [{ path: 'check.currency', value: check.currency }];
  if (check.min !== undefined) evidence.push({ path: 'check.min', value: check.min });
  if (check.max !== undefined) evidence.push({ path: 'check.max', value: check.max });

  const { amount, currency } = query.check;
  if (currency !== check.currency) {
    return {
      ...base,
      outcome: 'confirm',
      summary: `The published range is in ${check.currency} and the requested check is in ${currency}. FundSpec does not define a conversion, so compare at a dated exchange rate and confirm.`,
      evidence,
    };
  }
  const wanted = money(amount, currency);
  if (check.min !== undefined && amount < check.min) {
    return { ...base, outcome: 'conflict', summary: `${wanted} is below the published minimum of ${money(check.min, currency)}.`, evidence };
  }
  if (check.max !== undefined && amount > check.max) {
    return { ...base, outcome: 'conflict', summary: `${wanted} is above the published maximum of ${money(check.max, currency)}.`, evidence };
  }
  if (check.min !== undefined && check.max !== undefined) {
    return {
      ...base,
      outcome: 'match',
      summary: `${wanted} is within the published range of ${money(check.min, currency)} to ${money(check.max, currency)}, bounds included.`,
      evidence,
    };
  }
  if (check.min !== undefined) {
    return { ...base, outcome: 'match', summary: `${wanted} meets the published minimum of ${money(check.min, currency)}. No maximum is published.`, evidence };
  }
  return { ...base, outcome: 'match', summary: `${wanted} is within the published maximum of ${money(check.max!, currency)}. No minimum is published.`, evidence };
}

function dealFinding(profile: Profile, query: FounderQuery): Finding | undefined {
  if (query.dealType === undefined) return undefined;
  const evidence = [{ path: 'deal_types', value: profile.deal_types }];
  const base = { criterion: 'deal' as const, label: 'Kind of deal', evidence };
  const wanted = DEAL_TYPE_LABELS[query.dealType];
  if (profile.deal_types === undefined) {
    return { ...base, outcome: 'confirm', summary: 'The profile does not state which kinds of deal the investor does.' };
  }
  if (profile.deal_types === 'any') {
    return { ...base, outcome: 'match', summary: 'The investor states that it does any kind of deal.' };
  }
  if (profile.deal_types.includes(query.dealType)) {
    return { ...base, outcome: 'match', summary: `${wanted} is one of the published kinds of deal.` };
  }
  return { ...base, outcome: 'conflict', summary: `${wanted} is not one of the published kinds of deal.` };
}

function revenueFinding(profile: Profile, query: FounderQuery): Finding | undefined {
  if (query.revenue === undefined) return undefined;
  const base = { criterion: 'revenue' as const, label: 'Annual revenue' };
  const { revenue } = profile;
  if (revenue === undefined) {
    return { ...base, outcome: 'confirm', summary: 'The profile does not state a revenue range.', evidence: [{ path: 'revenue', value: undefined }] };
  }
  const evidence: Evidence[] = [{ path: 'revenue.currency', value: revenue.currency }];
  if (revenue.min !== undefined) evidence.push({ path: 'revenue.min', value: revenue.min });
  if (revenue.max !== undefined) evidence.push({ path: 'revenue.max', value: revenue.max });

  const { amount, currency } = query.revenue;
  if (currency !== revenue.currency) {
    return {
      ...base,
      outcome: 'confirm',
      summary: `The published range is in ${revenue.currency} and the company's revenue is in ${currency}. FundSpec does not define a conversion, so compare at a dated exchange rate and confirm.`,
      evidence,
    };
  }
  const stated = money(amount, currency);
  if (revenue.min !== undefined && amount < revenue.min) {
    return { ...base, outcome: 'conflict', summary: `Revenue of ${stated} is below the published minimum of ${money(revenue.min, currency)}.`, evidence };
  }
  if (revenue.max !== undefined && amount > revenue.max) {
    return { ...base, outcome: 'conflict', summary: `Revenue of ${stated} is above the published maximum of ${money(revenue.max, currency)}.`, evidence };
  }
  if (revenue.min !== undefined && revenue.max !== undefined) {
    return {
      ...base,
      outcome: 'match',
      summary: `Revenue of ${stated} is within the published range of ${money(revenue.min, currency)} to ${money(revenue.max, currency)}, bounds included.`,
      evidence,
    };
  }
  if (revenue.min !== undefined) {
    return { ...base, outcome: 'match', summary: `Revenue of ${stated} meets the published minimum of ${money(revenue.min, currency)}. No maximum is published.`, evidence };
  }
  return { ...base, outcome: 'match', summary: `Revenue of ${stated} is within the published maximum of ${money(revenue.max!, currency)}. No minimum is published.`, evidence };
}

function exclusionsFinding(profile: Profile): Finding {
  const evidence = [{ path: 'exclusions', value: profile.exclusions }];
  const base = { criterion: 'exclusions' as const, label: 'Exclusions', evidence };
  if (profile.exclusions === undefined) {
    return { ...base, outcome: 'confirm', summary: 'The profile does not state whether anything is excluded.' };
  }
  if (profile.exclusions.length === 0) {
    return { ...base, outcome: 'match', summary: 'The investor states that it has no exclusions.' };
  }
  return {
    ...base,
    outcome: 'confirm',
    summary: 'Exclusions are free text and cannot be compared mechanically. Read them against the company.',
  };
}

function freshnessFinding(profile: Profile, today: string): Finding {
  const evidence = [{ path: 'last_reviewed', value: profile.last_reviewed }];
  const base = { criterion: 'freshness' as const, label: 'Freshness', evidence };
  const age = daysBetween(profile.last_reviewed, today);
  if (age === undefined) {
    return { ...base, outcome: 'confirm', summary: 'The review date cannot be read.' };
  }
  if (age > STALE_AFTER_DAYS) {
    return { ...base, outcome: 'confirm', summary: `The profile was last reviewed ${age} days ago, which is more than ${STALE_AFTER_DAYS}. Treat every criterion as possibly out of date.` };
  }
  return { ...base, outcome: 'match', summary: `The profile was reviewed within the last ${STALE_AFTER_DAYS} days.` };
}

function approach(profile: Profile): Approach {
  const { inbound } = profile;
  if (inbound === undefined) {
    return {
      summary: 'The profile does not say how the investor wants to be approached. Check the website.',
      evidence: [{ path: 'inbound', value: undefined }, { path: 'website', value: profile.website }],
    };
  }
  const evidence: Evidence[] = [{ path: 'inbound.policy', value: inbound.policy }];
  if (inbound.apply_url !== undefined) evidence.push({ path: 'inbound.apply_url', value: inbound.apply_url });
  if (inbound.notes !== undefined) evidence.push({ path: 'inbound.notes', value: inbound.notes });

  if (inbound.policy === 'closed') {
    return { summary: 'The investor is not accepting inbound approaches. Do not pitch.', evidence };
  }
  if (inbound.policy === 'warm-intro') {
    const result: Approach = { summary: 'The investor asks to be approached through an introduction, not a cold pitch.', evidence };
    if (inbound.apply_url !== undefined) result.url = inbound.apply_url;
    return result;
  }
  if (inbound.apply_url !== undefined) {
    return { summary: 'The investor welcomes unsolicited approaches at its published application URL.', url: inbound.apply_url, evidence };
  }
  return { summary: 'The investor welcomes unsolicited approaches but publishes no application URL. Check the website.', evidence };
}

/**
 * Compare `query` with `profile`. The profile must already have passed
 * validation; this function does not re-validate it.
 */
export function matchProfile(profile: Profile, query: FounderQuery): MatchReport {
  const findings = [
    statusFinding(profile),
    stageFinding(profile, query),
    sectorFinding(profile, query),
    geographyFinding(profile, query),
    dealFinding(profile, query),
    checkFinding(profile, query),
    revenueFinding(profile, query),
    exclusionsFinding(profile),
    freshnessFinding(profile, query.today ?? todayUTC()),
  ].filter((finding): finding is Finding => finding !== undefined);

  const counts: Record<Outcome, number> = { match: 0, conflict: 0, confirm: 0 };
  for (const finding of findings) counts[finding.outcome] += 1;

  return { findings, approach: approach(profile), counts };
}
