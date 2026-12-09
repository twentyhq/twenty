import { buildInboxAttentionPreferences } from '@/settings/experience/utils/buildInboxAttentionPreferences';
import {
  InboxAttentionLevel,
  InboxPreferenceKey,
} from '~/generated-metadata/graphql';

describe('buildInboxAttentionPreferences', () => {
  it('builds an empty member scope when nothing is stored', () => {
    expect(
      buildInboxAttentionPreferences({
        __typename: 'InboxAttentionPreferences',
        member: [],
      }),
    ).toEqual({ member: {} });
  });

  it('keys the member scope by preference key and leaves out null values', () => {
    expect(
      buildInboxAttentionPreferences({
        __typename: 'InboxAttentionPreferences',
        member: [
          {
            __typename: 'InboxPreference',
            key: InboxPreferenceKey.MENTION,
            badge: InboxAttentionLevel.GRAY,
            push: null,
          },
          {
            __typename: 'InboxPreference',
            key: InboxPreferenceKey.FOLLOWED,
            badge: null,
            push: false,
          },
        ],
      }),
    ).toEqual({
      member: { MENTION: { badge: 'GRAY' }, FOLLOWED: { push: false } },
    });
  });
});
