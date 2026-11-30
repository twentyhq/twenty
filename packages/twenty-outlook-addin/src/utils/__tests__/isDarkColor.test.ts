import { describe, expect, it } from 'vitest';

import { isDarkColor } from '../isDarkColor';

describe('isDarkColor', () => {
  it.each([
    ['#ffffff', false],
    ['#FAF9F8', false],
    ['#292929', true],
    ['000000', true],
    ['not-a-color', false],
  ])('%s is dark: %s', (color, expected) => {
    expect(isDarkColor(color)).toBe(expected);
  });
});
