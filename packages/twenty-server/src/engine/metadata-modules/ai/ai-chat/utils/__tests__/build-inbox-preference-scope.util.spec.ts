import { buildInboxPreferenceScope } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-preference-scope.util';

describe('buildInboxPreferenceScope', () => {
  it('keeps only the fields that are set', () => {
    expect(
      buildInboxPreferenceScope([
        { key: 'MENTION', push: false },
        { key: 'ASSIGNED_INPUT', badge: 'GRAY', push: null },
        { key: 'FOLLOWED', badge: 'NONE', push: false },
      ]),
    ).toEqual({
      MENTION: { push: false },
      ASSIGNED_INPUT: { badge: 'GRAY' },
      FOLLOWED: { badge: 'NONE', push: false },
    });
  });

  it('drops a preference that keeps both defaults', () => {
    expect(
      buildInboxPreferenceScope([
        { key: 'DIRECT_MESSAGE', badge: null, push: null },
        { key: 'ASSIGNED' },
      ]),
    ).toEqual({});
  });

  it('builds an empty scope from an empty list', () => {
    expect(buildInboxPreferenceScope([])).toEqual({});
  });
});
