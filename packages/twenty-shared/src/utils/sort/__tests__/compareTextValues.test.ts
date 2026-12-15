import { compareTextValues } from '@/utils/sort/compareTextValues';

const sortTexts = (values: string[]) => [...values].sort(compareTextValues);

describe('compareTextValues', () => {
  it('should ignore case first and put lowercase before uppercase on ties', () => {
    expect(sortTexts(['KKR', 'b', 'Kestrel', 'A', 'a', 'B'])).toEqual([
      'a',
      'A',
      'b',
      'B',
      'Kestrel',
      'KKR',
    ]);
  });

  it('should sort accented letters next to their base letter', () => {
    expect(sortTexts(['Zoe', 'Émile', 'Ester', 'Estée', 'eclair'])).toEqual([
      'eclair',
      'Émile',
      'Estée',
      'Ester',
      'Zoe',
    ]);
  });

  it('should sort punctuation and digits before letters', () => {
    expect(sortTexts(['Lab', 'La Mer', '1-800 Contacts', '_under'])).toEqual([
      '_under',
      '1-800 Contacts',
      'La Mer',
      'Lab',
    ]);
  });

  it('should break canonically equivalent ties by code point', () => {
    const composed = 'é';
    const decomposed = 'é';

    expect(compareTextValues(composed, decomposed)).toBe(1);
    expect(compareTextValues(decomposed, composed)).toBe(-1);
    expect(compareTextValues(composed, composed)).toBe(0);
  });
});
