import { describe, expect, it } from 'vitest';

import { buildAccentInsensitiveLikePattern } from 'src/logic-functions/utils/build-accent-insensitive-like-pattern.util';

describe('buildAccentInsensitiveLikePattern', () => {
  it.each([
    ['Daphne', 'D_ph__'],
    ['Daphné', 'D_ph__'],
    ['Müller', 'M_ll_r'],
    ['E\u0301mile', '_m_l_'],
    ['Ana_%', '___\\_\\%'],
  ])('turns %s into %s', (value, pattern) => {
    expect(buildAccentInsensitiveLikePattern(value)).toBe(pattern);
  });
});
