import { getNumberedViewName } from '@/views/utils/getNumberedViewName';

describe('getNumberedViewName', () => {
  it('numbers the copy from 2', () => {
    expect(
      getNumberedViewName({
        viewName: 'Best leads',
        existingViewNames: ['Best leads'],
      }),
    ).toBe('Best leads 2');
  });

  it('skips the numbers already taken', () => {
    expect(
      getNumberedViewName({
        viewName: 'Best leads',
        existingViewNames: ['Best leads', 'Best leads 2', 'Best leads 3'],
      }),
    ).toBe('Best leads 4');
  });
});
