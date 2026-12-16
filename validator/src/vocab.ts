/**
 * Vocabularies defined by FundSpec v0.1.
 *
 * The values here mirror the enums in spec/v0.1/schema.json; a test fails if
 * they drift apart. Labels are for human-facing tools only and are not part
 * of the specification.
 */

export const SUPPORTED_VERSION = '0.1';
export const SCHEMA_URL = 'https://fundspec.org/schema/v0.1.json';
export const WELL_KNOWN_PATH = '/.well-known/fundspec.json';
/** Link relation type that declares a profile from the investor's website. */
export const LINK_RELATION = 'fundspec';
export const MAX_PROFILE_BYTES = 65536;
export const STALE_AFTER_DAYS = 365;

export const INVESTOR_TYPES = [
  'vc',
  'angel',
  'cvc',
  'family-office',
  'accelerator',
  'syndicate',
  'other',
] as const;
export type InvestorType = (typeof INVESTOR_TYPES)[number];

export const INVESTOR_TYPE_LABELS: Record<InvestorType, string> = {
  vc: 'Venture capital firm',
  angel: 'Angel investor',
  cvc: 'Corporate venture capital',
  'family-office': 'Family office',
  accelerator: 'Accelerator or incubator',
  syndicate: 'Syndicate or angel group',
  other: 'Other',
};

export const STATUSES = ['active', 'paused', 'closed'] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<Status, string> = {
  active: 'Active: making new investments',
  paused: 'Paused: temporarily not making new investments',
  closed: 'Closed: no longer making new investments',
};

export const STAGES = ['pre-seed', 'seed', 'series-a', 'series-b', 'series-c', 'growth'] as const;
export type Stage = (typeof STAGES)[number];

export const STAGE_LABELS: Record<Stage, string> = {
  'pre-seed': 'Pre-seed',
  seed: 'Seed',
  'series-a': 'Series A',
  'series-b': 'Series B',
  'series-c': 'Series C',
  growth: 'Growth (Series D and later)',
};

export const INBOUND_POLICIES = ['open', 'warm-intro', 'closed'] as const;
export type InboundPolicy = (typeof INBOUND_POLICIES)[number];

export const INBOUND_POLICY_LABELS: Record<InboundPolicy, string> = {
  open: 'Open: unsolicited approaches are welcome',
  'warm-intro': 'Warm intro: approach through an introduction',
  closed: 'Closed: not accepting inbound approaches',
};

/**
 * Recommended sector slugs. Profiles may use other slugs; consumers cannot
 * assume they know what an unlisted slug means.
 */
export const RECOMMENDED_SECTORS = [
  'ai',
  'biotech',
  'climate',
  'consumer',
  'crypto',
  'cybersecurity',
  'defense',
  'developer-tools',
  'education',
  'energy',
  'enterprise-software',
  'fintech',
  'food-agriculture',
  'gaming',
  'hardware',
  'healthcare',
  'industrial',
  'marketplaces',
  'media',
  'mobility',
  'real-estate',
  'robotics',
  'space',
] as const;

export const SECTOR_LABELS: Record<(typeof RECOMMENDED_SECTORS)[number], string> = {
  ai: 'AI and machine learning',
  biotech: 'Biotech and life sciences',
  climate: 'Climate',
  consumer: 'Consumer',
  crypto: 'Crypto and web3',
  cybersecurity: 'Cybersecurity',
  defense: 'Defense',
  'developer-tools': 'Developer tools',
  education: 'Education',
  energy: 'Energy',
  'enterprise-software': 'Enterprise software',
  fintech: 'Fintech',
  'food-agriculture': 'Food and agriculture',
  gaming: 'Gaming',
  hardware: 'Hardware',
  healthcare: 'Healthcare',
  industrial: 'Industrial and manufacturing',
  marketplaces: 'Marketplaces',
  media: 'Media',
  mobility: 'Mobility and transport',
  'real-estate': 'Real estate and construction',
  robotics: 'Robotics',
  space: 'Space',
};

export interface Check {
  currency: string;
  min?: number;
  max?: number;
}

export interface Inbound {
  policy: InboundPolicy;
  apply_url?: string;
  notes?: string;
}

/** A profile that has passed validation against FundSpec v0.1. */
export interface Profile {
  $schema?: string;
  fundspec: '0.1';
  name: string;
  website: string;
  investor_type: InvestorType;
  status: Status;
  stages?: 'any' | Stage[];
  sectors?: 'any' | string[];
  geography?: 'any' | string[];
  check?: Check;
  thesis?: string;
  exclusions?: string[];
  inbound?: Inbound;
  last_reviewed: string;
  extensions?: Record<string, Record<string, unknown>>;
}

/** The order members are written in by FundSpec tools. Not normative. */
export const CANONICAL_KEY_ORDER = [
  '$schema',
  'fundspec',
  'name',
  'website',
  'investor_type',
  'status',
  'stages',
  'sectors',
  'geography',
  'check',
  'thesis',
  'exclusions',
  'inbound',
  'last_reviewed',
  'extensions',
] as const;
