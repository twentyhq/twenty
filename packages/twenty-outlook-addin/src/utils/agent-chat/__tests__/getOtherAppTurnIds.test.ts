import { describe, expect, it } from 'vitest';

import { getOtherAppTurnIds } from '../getOtherAppTurnIds';

const messages = [
  {
    role: 'user' as const,
    metadata: { turnId: 'from-addin', senderApplicationId: 'addin' },
  },
  { role: 'assistant' as const, metadata: { turnId: 'from-addin' } },
  {
    role: 'user' as const,
    metadata: { turnId: 'from-other-app', senderApplicationId: 'other-app' },
  },
  { role: 'user' as const, metadata: { turnId: 'from-twenty' } },
  {
    role: 'assistant' as const,
    metadata: { turnId: 'signal', senderApplicationId: 'signals' },
  },
];

describe('getOtherAppTurnIds', () => {
  it('keeps only the turns another app started', () => {
    expect(
      getOtherAppTurnIds({ messages, addinApplicationId: 'addin' }),
    ).toEqual(new Set(['from-other-app']));
  });

  it('keeps none while the add-in does not know which app it is', () => {
    expect(getOtherAppTurnIds({ messages, addinApplicationId: null })).toEqual(
      new Set(),
    );
  });
});
