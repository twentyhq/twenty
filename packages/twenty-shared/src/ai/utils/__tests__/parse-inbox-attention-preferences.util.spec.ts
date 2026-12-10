import { parseInboxAttentionPreferences } from '@/ai/utils/parse-inbox-attention-preferences.util';

describe('parseInboxAttentionPreferences', () => {
  it('keeps valid member preferences', () => {
    const preferences = {
      member: { MENTION: { push: false }, ASSIGNED_INPUT: { badge: 'GRAY' } },
    };

    expect(parseInboxAttentionPreferences(preferences)).toEqual(preferences);
  });

  it('drops unknown keys and values', () => {
    expect(
      parseInboxAttentionPreferences({
        member: {
          MENTION: { badge: 'BLUE', push: false, sound: true },
          QUESTION: { push: false },
          FOLLOWED: { badge: 'PURPLE' },
          ASSIGNED: 'NONE',
        },
        channels: { general: { FOLLOWED: { push: false } } },
        version: 2,
      }),
    ).toEqual({ member: { MENTION: { push: false } } });
  });

  it('drops member preferences that are not an object', () => {
    expect(parseInboxAttentionPreferences({ member: 'NONE' })).toEqual({});
  });

  it.each([null, 'NONE', 42, [], undefined])(
    'returns undefined for the corrupt value %j',
    (value) => {
      expect(parseInboxAttentionPreferences(value)).toBeUndefined();
    },
  );
});
