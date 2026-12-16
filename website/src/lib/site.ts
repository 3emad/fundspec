/** Facts about the site that several pages need. */

export const SITE_URL = 'https://fundspec.org';
export const REPO_URL = 'https://github.com/fundspec/fundspec';
export const ISSUES_URL = `${REPO_URL}/issues`;
export const NEW_ISSUE_URL = `${REPO_URL}/issues/new/choose`;
export const CONTRIBUTING_URL = `${REPO_URL}/blob/main/CONTRIBUTING.md`;
export const PROCESS_URL = `${REPO_URL}/blob/main/spec/PROCESS.md`;
export const CHANGELOG_URL = `${REPO_URL}/blob/main/CHANGELOG.md`;

/** The maintainer's account on X. */
export const X_URL = 'https://x.com/tambi_jalouqa';

export const VERSION = '0.1';
export const VERSION_LABEL = 'FundSpec v0.1';
export const STATUS_LABEL = 'Draft for public comment';

export const NAV = [
  { href: '/spec/', label: 'Spec' },
  { href: '/examples/', label: 'Examples' },
  { href: '/generator/', label: 'Generator' },
  { href: '/validator/', label: 'Validator' },
  { href: '/agents/', label: 'Agents' },
] as const;

/** Every HTML route, for the sitemap and for the build check. */
export const ROUTES = ['/', '/spec/', '/spec/v0.1/', '/examples/', '/generator/', '/validator/', '/agents/'] as const;
