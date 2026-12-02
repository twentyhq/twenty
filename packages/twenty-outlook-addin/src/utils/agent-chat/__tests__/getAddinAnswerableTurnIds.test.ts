import { describe, expect, it } from 'vitest';

import { getAddinAnswerableTurnIds } from '../getAddinAnswerableTurnIds';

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

describe('getAddinAnswerableTurnIds', () => {
  it('keeps only the turns the add-in started', () => {
    expect(
      getAddinAnswerableTurnIds({ messages, addinApplicationId: 'addin' }),
    ).toEqual(new Set(['from-addin']));
  });

  it('keeps none when the add-in cannot tell which app it is', () => {
    expect(
      getAddinAnswerableTurnIds({ messages, addinApplicationId: null }),
    ).toEqual(new Set());
  });
});
