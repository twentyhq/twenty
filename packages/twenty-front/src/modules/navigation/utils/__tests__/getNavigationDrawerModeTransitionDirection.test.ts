import { getNavigationDrawerModeTransitionDirection } from '@/navigation/utils/getNavigationDrawerModeTransitionDirection';

describe('getNavigationDrawerModeTransitionDirection', () => {
  it('slides in from the right when moving to a later tab', () => {
    expect(
      getNavigationDrawerModeTransitionDirection({
        previousPosition: 0,
        nextPosition: 2,
        textDirection: 'ltr',
      }),
    ).toBe(1);
  });

  it('slides in from the left when moving to an earlier tab', () => {
    expect(
      getNavigationDrawerModeTransitionDirection({
        previousPosition: 3,
        nextPosition: 1,
        textDirection: 'ltr',
      }),
    ).toBe(-1);
  });

  it('mirrors the slide when the switcher is laid out right to left', () => {
    expect(
      getNavigationDrawerModeTransitionDirection({
        previousPosition: 0,
        nextPosition: 2,
        textDirection: 'rtl',
      }),
    ).toBe(-1);
  });
});
