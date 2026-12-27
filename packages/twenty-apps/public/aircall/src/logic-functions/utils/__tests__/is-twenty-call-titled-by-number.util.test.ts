import { describe, expect, it } from 'vitest';

import { isTwentyCallTitledByNumber } from 'src/logic-functions/utils/is-twenty-call-titled-by-number.util';

describe('isTwentyCallTitledByNumber', () => {
  it.each([
    ['Call with +1 814-564-3543', true],
    ['Call with +18145643543', true],
    ['Call with +1 (814) 564.3543', true],
    ['Call with +1 415-429-0263', false],
    ['Call with Jane Smith', false],
    ['Call with +1 814-564-3543 about pricing', false],
    ['+1 814-564-3543', false],
    ['Call with ', false],
  ])('should read "%s" as %s', (title, expected) => {
    expect(isTwentyCallTitledByNumber({ title, handle: '+18145643543' })).toBe(
      expected,
    );
  });
});
