import { buildInboxPreferenceScopeWithChange } from '@/settings/experience/utils/buildInboxPreferenceScopeWithChange';

describe('buildInboxPreferenceScopeWithChange', () => {
  it('stores a value that differs from the default', () => {
    expect(
      buildInboxPreferenceScopeWithChange({
        scope: {},
        key: 'DIRECT_MESSAGE',
        change: { push: false },
      }),
    ).toEqual({ DIRECT_MESSAGE: { push: false } });
  });

  it('keeps the other value of the row and the other rows', () => {
    expect(
      buildInboxPreferenceScopeWithChange({
        scope: { MENTION: { badge: 'GRAY' }, FOLLOWED: { push: false } },
        key: 'MENTION',
        change: { push: false },
      }),
    ).toEqual({
      MENTION: { badge: 'GRAY', push: false },
      FOLLOWED: { push: false },
    });
  });

  it('drops a value set back to its default', () => {
    expect(
      buildInboxPreferenceScopeWithChange({
        scope: { MENTION: { badge: 'GRAY', push: false } },
        key: 'MENTION',
        change: { push: true },
      }),
    ).toEqual({ MENTION: { badge: 'GRAY' } });
  });

  it('drops a row whose values all equal the defaults', () => {
    expect(
      buildInboxPreferenceScopeWithChange({
        scope: { MENTION: { push: false }, FOLLOWED: { badge: 'RED' } },
        key: 'MENTION',
        change: { push: true },
      }),
    ).toEqual({ FOLLOWED: { badge: 'RED' } });
  });

  it('compares with the default of the changed row', () => {
    expect(
      buildInboxPreferenceScopeWithChange({
        scope: { FOLLOWED: { badge: 'RED' } },
        key: 'FOLLOWED',
        change: { badge: 'GRAY' },
      }),
    ).toEqual({});
    expect(
      buildInboxPreferenceScopeWithChange({
        scope: {},
        key: 'MENTION',
        change: { badge: 'GRAY' },
      }),
    ).toEqual({ MENTION: { badge: 'GRAY' } });
  });
});
