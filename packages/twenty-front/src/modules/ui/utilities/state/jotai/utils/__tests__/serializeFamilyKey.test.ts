import { serializeFamilyKey } from '@/ui/utilities/state/jotai/utils/serializeFamilyKey';

describe('serializeFamilyKey', () => {
  it('gives the same key whatever the property order, at every depth', () => {
    expect(
      serializeFamilyKey({
        columnIndex: 1,
        rowIndex: 2,
        scope: { b: 1, a: 2 },
      }),
    ).toBe(
      serializeFamilyKey({
        scope: { a: 2, b: 1 },
        rowIndex: 2,
        columnIndex: 1,
      }),
    );
  });

  it('keeps strings as they are and arrays in their order', () => {
    expect(serializeFamilyKey('recordId')).toBe('recordId');
    expect(serializeFamilyKey(['b', 'a'])).toBe('["b","a"]');
  });
});
