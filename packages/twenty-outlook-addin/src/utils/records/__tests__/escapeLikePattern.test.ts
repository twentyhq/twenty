import { describe, expect, it } from 'vitest';

import { escapeLikePattern } from '../escapeLikePattern';

describe('escapeLikePattern', () => {
  it('escapes LIKE wildcards and the escape character', () => {
    expect(escapeLikePattern('first_last%@acme.com')).toBe(
      'first\\_last\\%@acme.com',
    );
    expect(escapeLikePattern('a\\b')).toBe('a\\\\b');
  });
});
