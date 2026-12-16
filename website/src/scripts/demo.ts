import type { BusinessModel, DealType, Stage } from '@fundspec/validator/vocab';
import type { Profile } from '@fundspec/validator/vocab';
import { renderReport, type DemoInput } from '../lib/demo.ts';
import { parseAmount } from '../lib/generator.ts';

const form = document.querySelector<HTMLFormElement>('#demo-form');
const output = document.querySelector<HTMLElement>('#demo-report');
const data = document.querySelector<HTMLScriptElement>('#demo-profiles');

if (form && output && data) {
  const profiles = JSON.parse(data.textContent ?? '{}') as Record<string, Profile>;
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement;
  const checkError = document.querySelector<HTMLElement>('#demo-check-error')!;

  const update = () => {
    const profile = profiles[field('investor').value];
    const amount = parseAmount(field('check').value);
    const round = parseAmount(field('round').value);
    const bad = typeof amount !== 'number' || amount <= 0;
    field('check').setAttribute('aria-invalid', String(bad));
    checkError.textContent = bad ? 'Enter the check as a whole amount, such as 500000 or 500k.' : '';
    if (!profile || bad) return;

    const input: DemoInput = {
      stage: field('stage').value as Stage,
      country: field('country').value,
      check: { amount, currency: field('currency').value },
    };
    const sector = field('sector').value;
    if (sector) input.sectors = [sector];
    if (typeof round === 'number' && round > 0) input.round = round;
    const deal = field('deal').value;
    if (deal) input.dealType = deal as DealType;
    const revenue = parseAmount(field('revenue').value);
    if (typeof revenue === 'number') input.revenue = { amount: revenue, currency: field('currency').value };
    const ebitda = parseAmount(field('ebitda').value);
    if (typeof ebitda === 'number') input.ebitda = { amount: ebitda, currency: field('currency').value };
    const model = field('model').value;
    if (model) input.businessModel = model as BusinessModel;
    output.innerHTML = renderReport(profile, input);
  };

  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    update();
  });
  update();
}
