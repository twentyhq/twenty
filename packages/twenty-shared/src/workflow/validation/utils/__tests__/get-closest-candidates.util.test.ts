import { getClosestCandidates } from '../get-closest-candidates.util';

describe('getClosestCandidates', () => {
  it('should rank the closest candidates first', () => {
    expect(
      getClosestCandidates('employes', ['name', 'employees', 'employee']),
    ).toEqual(['employees', 'employee']);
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
