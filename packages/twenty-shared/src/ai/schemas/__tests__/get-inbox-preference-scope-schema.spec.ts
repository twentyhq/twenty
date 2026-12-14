import { getInboxPreferenceScopeSchema } from '@/ai/schemas/get-inbox-preference-scope-schema';

describe('getInboxPreferenceScopeSchema', () => {
  it('accepts partial preferences on known keys', () => {
    const scope = {
      MENTION: { push: false },
      ASSIGNED_INPUT: { badge: 'GRAY' },
      FOLLOWED: { badge: 'NONE', push: false },
    };

    expect(getInboxPreferenceScopeSchema().parse(scope)).toEqual(scope);
  });

  it('accepts an empty scope', () => {
    expect(getInboxPreferenceScopeSchema().parse({})).toEqual({});
  });

  it.each([
    ['an unknown key', { QUESTION: { push: false } }],
    ['an unknown badge', { MENTION: { badge: 'BLUE' } }],
    ['a non boolean push', { MENTION: { push: 'false' } }],
    ['an unknown field', { MENTION: { push: false, sound: true } }],
    ['a non object override', { MENTION: false }],
  ])('rejects %s', (_label, scope) => {
    expect(getInboxPreferenceScopeSchema().safeParse(scope).success).toBe(
      false,
    );
  });
});
