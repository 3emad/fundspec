import { describe, expect, it } from 'vitest';
import { COUNTRY_CODES, REGION_CODES, REGION_MEMBERS, geographyName, regionContains } from '../src/index.ts';

describe('geography data', () => {
  it('covers the 249 ISO 3166-1 codes plus XK', () => {
    expect(COUNTRY_CODES.size).toBe(250);
    expect(COUNTRY_CODES.has('XK')).toBe(true);
  });

  it('contains only codes the platform can name', () => {
    const names = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });
    const unnamed = [...COUNTRY_CODES].filter((code) => !names.of(code));
    expect(unnamed).toEqual([]);
  });

  it('places every country except Antarctica in exactly one continental region', () => {
    const continents = ['002', '019', '142', '150', '009'] as const;
    for (const country of COUNTRY_CODES) {
      const homes = continents.filter((region) => regionContains(region, country));
      expect(homes, country).toHaveLength(country === 'AQ' ? 0 : 1);
    }
  });

  it('splits the Americas into its two subregions', () => {
    const union = new Set([...REGION_MEMBERS['021'], ...REGION_MEMBERS['419']]);
    expect(union).toEqual(new Set(REGION_MEMBERS['019']));
    expect(REGION_MEMBERS['021'].size + REGION_MEMBERS['419'].size).toBe(REGION_MEMBERS['019'].size);
  });

  it('answers containment questions', () => {
    expect(regionContains('150', 'DE')).toBe(true);
    expect(regionContains('150', 'GB')).toBe(true);
    expect(regionContains('150', 'US')).toBe(false);
    expect(regionContains('021', 'US')).toBe(true);
    expect(regionContains('419', 'MX')).toBe(true);
    expect(regionContains('021', 'MX')).toBe(false);
    expect(regionContains('142', 'SG')).toBe(true);
    expect(regionContains('002', 'NG')).toBe(true);
    expect(regionContains('009', 'AU')).toBe(true);
  });

  it('names codes', () => {
    expect(geographyName('150')).toBe('Europe');
    expect(geographyName('GB')).toBe('United Kingdom');
    expect(REGION_CODES).toHaveLength(7);
  });
});
