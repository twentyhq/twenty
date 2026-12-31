import { resolveApplicationCategories } from '@/application/utils/resolveApplicationCategories';

describe('resolveApplicationCategories', () => {
  it('should keep the declared categories in order', () => {
    expect(
      resolveApplicationCategories({
        categories: ['Messaging channels', 'Talk to Twenty'],
        category: 'Productivity',
      }),
    ).toEqual(['Messaging channels', 'Talk to Twenty']);
  });

  it('should drop unknown and repeated categories and keep two at most', () => {
    expect(
      resolveApplicationCategories({
        categories: [
          'Unknown',
          'Productivity',
          'Productivity',
          'Customer insights',
          'Other',
        ],
      }),
    ).toEqual(['Productivity', 'Customer insights']);
  });

  it.each([
    ['Communication', 'Messaging channels'],
    ['Enrichment', 'Data & enrichment'],
    ['Search', 'Data & enrichment'],
    ['Product management', 'Productivity'],
    ['Productivity', 'Productivity'],
    ['Something custom', 'Other'],
    ['', 'Other'],
    [null, 'Other'],
    [undefined, 'Other'],
  ])('should resolve the legacy category %p to %p', (category, expected) => {
    expect(resolveApplicationCategories({ category })).toEqual([expected]);
  });

  it('should fall back to the legacy category when no declared one is known', () => {
    expect(
      resolveApplicationCategories({
        categories: 'Productivity',
        category: 'Data',
      }),
    ).toEqual(['Data & enrichment']);
  });
});
