import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const TODAY = '2026-12-16';

const root = new URL('../../', import.meta.url);

export function repoPath(relative: string): string {
  return fileURLToPath(new URL(relative, root));
}

export function read(relative: string): string {
  return readFileSync(repoPath(relative), 'utf8');
}

export function readJson<T = Record<string, unknown>>(relative: string): T {
  return JSON.parse(read(relative)) as T;
}

export const VALID_EXAMPLES = readdirSync(repoPath('examples'))
  .filter((name) => name.endsWith('.json'))
  .sort();

export const INVALID_EXAMPLES = readdirSync(repoPath('examples/invalid'))
  .filter((name) => name.endsWith('.json'))
  .sort();

/** A minimal valid profile, with optional overrides merged in. */
export function minimal(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    fundspec: '0.1',
    name: 'Test Example Capital',
    website: 'https://test.example',
    investor_type: 'vc',
    status: 'active',
    last_reviewed: '2026-12-01',
    ...overrides,
  };
}
