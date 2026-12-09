import { getPinwheelSegments } from '@/side-panel/pages/page-layout/utils/getPinwheelSegments';

describe('getPinwheelSegments', () => {
  it('returns one blade and one ring arc per color', () => {
    expect(getPinwheelSegments({ count: 5 })).toHaveLength(5);
  });

  it('starts the first blade and ring arc at the top of the circle', () => {
    const [firstSegment] = getPinwheelSegments({ count: 5 });

    expect(firstSegment.bladePath).toBe(
      'M7 7Q4.1 3.77 7 0A7 7 0 0 1 13.66 4.84Q9.17 3.24 7 7Z',
    );
    expect(firstSegment.ringPath).toBe('M7 0.5A6.5 6.5 0 0 1 13.18 4.99');
  });

  it('closes the ring where it started', () => {
    const segments = getPinwheelSegments({ count: 4 });

    expect(segments[3].ringPath.endsWith('7 0.5')).toBe(true);
  });
});
