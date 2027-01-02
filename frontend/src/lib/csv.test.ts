import { describe, expect, it } from 'vitest';
import { extractGuestsFromCsv } from './csv';

describe('extractGuestsFromCsv', () => {
  it('parses valid id,name CSV rows including quoted fields', () => {
    const csv = 'id,name\n1,"Mr and Mrs Chan Dara"\n2,Sokha Family\n';
    expect(extractGuestsFromCsv(csv)).toEqual([
      { sourceId: '1', name: 'Mr and Mrs Chan Dara' },
      { sourceId: '2', name: 'Sokha Family' },
    ]);
  });

  it('throws when required columns are missing', () => {
    expect(() => extractGuestsFromCsv('full_name\nAlice\n')).toThrow(
      'CSV needs "id" and "name" columns.',
    );
  });
});
