/** Shared rendering of validation results for the generator and the validator. */

import type { Issue, ValidationResult } from '@fundspec/validator';
import { escapeHtml } from './highlight.ts';

const STAGE_LABELS: Record<Issue['stage'], string> = {
  parse: 'JSON syntax',
  version: 'version',
  schema: 'schema',
  semantic: 'semantic rule',
};

export function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

export function issueHtml(issue: Issue): string {
  const where = [issue.line !== undefined ? `line ${issue.line}, column ${issue.column ?? 1}` : '', STAGE_LABELS[issue.stage]].filter(Boolean).join(' · ');
  return `<li class="issue">
  <div class="issue-head">
    <span class="sev ${issue.severity}">${issue.severity}</span>
    <span class="path">${escapeHtml(issue.path || '(document)')}</span>
    <span class="where">${escapeHtml(where)}</span>
  </div>
  <p>${escapeHtml(issue.message)}</p>
  <p class="fix">${escapeHtml(issue.fix)}</p>
</li>`;
}

export function issuesHtml(issues: Issue[]): string {
  return issues.length === 0 ? '' : `<ul class="issues">${issues.map(issueHtml).join('')}</ul>`;
}

export interface Summary {
  tone: 'ok' | 'warn' | 'bad';
  title: string;
  detail: string;
}

export function summarise(result: ValidationResult): Summary {
  const errors = result.issues.filter((issue) => issue.severity === 'error').length;
  const warnings = result.issues.length - errors;
  if (errors > 0) {
    const first = result.issues.find((issue) => issue.severity === 'error')!;
    const detail =
      first.stage === 'parse'
        ? 'The document could not be read as a JSON object, so nothing else was checked.'
        : first.stage === 'version'
          ? 'The version is not one this validator supports, so the rest of the document was not checked.'
          : warnings > 0
            ? `Also ${plural(warnings, 'warning')}. Each problem is listed with its location and a fix.`
            : 'Each problem is listed with its location and a fix.';
    return { tone: 'bad', title: `Not valid: ${plural(errors, 'error')}`, detail };
  }
  const caveat = 'The document is well formed. That does not verify who published it or whether its claims are true.';
  if (warnings > 0) {
    return { tone: 'warn', title: `Valid FundSpec ${result.version} profile, with ${plural(warnings, 'warning')}`, detail: caveat };
  }
  return { tone: 'ok', title: `Valid FundSpec ${result.version} profile`, detail: caveat };
}

export function summaryHtml(summary: Summary): string {
  return `<strong>${escapeHtml(summary.title)}</strong>${escapeHtml(summary.detail)}`;
}
