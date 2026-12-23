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
});
