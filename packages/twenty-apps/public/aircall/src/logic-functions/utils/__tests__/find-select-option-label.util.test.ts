import { describe, expect, it } from 'vitest';

import { findSelectOptionLabel } from 'src/logic-functions/utils/find-select-option-label.util';

describe('findSelectOptionLabel', () => {
  it.each([
    { options: [{ value: 'NEW', label: 'Fresh' }], expected: 'Fresh' },
    { options: [{ value: 'WON', label: 'Won' }], expected: null },
    { options: null, expected: null },
  ])('should find $expected in $options', ({ options, expected }) => {
    expect(findSelectOptionLabel({ options, value: 'NEW' })).toBe(expected);
  });
});
