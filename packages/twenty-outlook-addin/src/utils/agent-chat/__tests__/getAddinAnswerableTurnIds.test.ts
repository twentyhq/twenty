import { describe, expect, it } from 'vitest';

import { getAddinAnswerableTurnIds } from '../getAddinAnswerableTurnIds';

describe('getAddinAnswerableTurnIds', () => {
  it('keeps turns started by an app message and drops the others', () => {
    expect(
      getAddinAnswerableTurnIds([
        {
          role: 'user',
          metadata: { turnId: 'from-addin', senderApplicationId: 'addin' },
        },
        { role: 'assistant', metadata: { turnId: 'from-addin' } },
        { role: 'user', metadata: { turnId: 'from-twenty' } },
        {
          role: 'assistant',
          metadata: { turnId: 'signal', senderApplicationId: 'signals' },
        },
      ]),
    ).toEqual(new Set(['from-addin']));
  });
});
