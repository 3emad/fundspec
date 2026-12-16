import { validateText } from '@fundspec/validator';
import { issuesHtml, summarise, summaryHtml } from '../lib/issues.ts';
import { announce } from './copy.ts';

const input = document.querySelector<HTMLTextAreaElement>('#val-input')!;
const status = document.querySelector<HTMLElement>('#val-status')!;
const list = document.querySelector<HTMLElement>('#val-issues')!;
const file = document.querySelector<HTMLInputElement>('#val-file')!;
const examples = JSON.parse(document.querySelector('#val-examples')?.textContent ?? '{}') as Record<string, string>;

const EMPTY = '<strong>Nothing to check yet</strong>Paste a profile, choose a file or try an example.';

function run(): void {
  if (input.value.trim() === '') {
    status.className = 'status';
    status.innerHTML = EMPTY;
    list.innerHTML = '';
    return;
  }
  const result = validateText(input.value);
  const summary = summarise(result);
  status.className = `status ${summary.tone}`;
  status.innerHTML = summaryHtml(summary);
  list.innerHTML = issuesHtml(result.issues);
}

function load(text: string, source: string): void {
  input.value = text;
  run();
  announce(`Loaded ${source}.`);
}

let timer: number | undefined;
input.addEventListener('input', () => {
  window.clearTimeout(timer);
  timer = window.setTimeout(run, 250);
});

document.querySelector('#val-run')!.addEventListener('click', () => {
  run();
  status.scrollIntoView({ block: 'nearest' });
});

document.querySelector('#val-clear')!.addEventListener('click', () => {
  input.value = '';
  run();
  input.focus();
});

// The file is read by the browser from disk. It is not sent anywhere.
file.addEventListener('change', () => {
  const chosen = file.files?.[0];
  if (!chosen) return;
  void chosen.text().then((text) => {
    load(text, chosen.name);
    file.value = '';
  });
});

document.querySelector('#val-choose')!.addEventListener('click', () => file.click());

for (const button of document.querySelectorAll<HTMLButtonElement>('button[data-example]')) {
  button.addEventListener('click', () => {
    const text = examples[button.dataset.example ?? ''];
    if (text !== undefined) load(text, `the example ${button.dataset.example}.json`);
  });
}

const requested = new URLSearchParams(window.location.search).get('example');
if (requested && examples[requested] !== undefined) load(examples[requested], `the example ${requested}.json`);
