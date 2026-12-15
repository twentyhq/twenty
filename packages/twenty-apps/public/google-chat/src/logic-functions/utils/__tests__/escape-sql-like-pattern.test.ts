import { describe, expect, it } from 'vitest';

import { escapeSqlLikePattern } from 'src/logic-functions/utils/escape-sql-like-pattern';

describe('escaping text used in a LIKE filter', () => {
  it('leaves plain text as it is', () => {
    expect(escapeSqlLikePattern('spaces/AAAA1234')).toBe('spaces/AAAA1234');
  });

  it('escapes the wildcards and the escape character', () => {
    expect(escapeSqlLikePattern('50%_off\\now')).toBe('50\\%\\_off\\\\now');
  });
});
