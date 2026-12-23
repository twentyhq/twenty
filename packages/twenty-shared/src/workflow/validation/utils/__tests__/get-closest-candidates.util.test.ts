import { getClosestCandidates } from '../get-closest-candidates.util';

describe('getClosestCandidates', () => {
  it('should rank the closest candidates first', () => {
    expect(
      getClosestCandidates('employes', ['name', 'emplyee', 'employees']),
    ).toEqual(['employees', 'emplyee']);
  });

  it('should drop candidates too far from the target', () => {
    expect(getClosestCandidates('owner', ['name', 'address'])).toEqual([]);
  });

  it('should return at most three candidates', () => {
    expect(
      getClosestCandidates('name', ['names', 'named', 'nam', 'namer']),
    ).toHaveLength(3);
  });

  it('should keep a candidate at exactly half its length from the target', () => {
    expect(getClosestCandidates('ab', ['abcd'])).toEqual(['abcd']);
    expect(getClosestCandidates('a', ['abcd'])).toEqual([]);
  });

  it('should return no candidate rather than compare very long strings', () => {
    expect(
      getClosestCandidates('a'.repeat(50_000), ['a'.repeat(50_001)]),
    ).toEqual([]);
  });

  it('should not let candidates of an unrelated length prevent a ranking', () => {
    expect(
      getClosestCandidates('a'.repeat(2_000), [
        ...Array.from({ length: 1_000 }, (_, index) => `short${index}`),
        'a'.repeat(2_001),
      ]),
    ).toEqual(['a'.repeat(2_001)]);
  });

  it('should still rank thousands of candidates of a usual length', () => {
    const candidates = Array.from(
      { length: 3_000 },
      (_, index) => `data.items.${index}.customer.address.city`,
    );

    expect(
      getClosestCandidates('data.items.1234.customer.adress.city', candidates),
    ).toContain('data.items.1234.customer.address.city');
  });
});
