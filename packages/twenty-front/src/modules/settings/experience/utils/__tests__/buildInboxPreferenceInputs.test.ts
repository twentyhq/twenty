import { buildInboxPreferenceInputs } from '@/settings/experience/utils/buildInboxPreferenceInputs';
import {
  InboxAttentionLevel,
  InboxPreferenceKey,
} from '~/generated-metadata/graphql';

describe('buildInboxPreferenceInputs', () => {
  it('builds no input for an empty scope', () => {
    expect(buildInboxPreferenceInputs({})).toEqual([]);
  });

  it('lists the stored rows in push order with null for unset values', () => {
    expect(
      buildInboxPreferenceInputs({
        FOLLOWED: { push: false },
        MENTION: { badge: 'GRAY', push: true },
        DIRECT_MESSAGE: { badge: 'NONE' },
      }),
    ).toEqual([
      {
        key: InboxPreferenceKey.DIRECT_MESSAGE,
        badge: InboxAttentionLevel.NONE,
        push: null,
      },
      {
        key: InboxPreferenceKey.MENTION,
        badge: InboxAttentionLevel.GRAY,
        push: true,
      },
      { key: InboxPreferenceKey.FOLLOWED, badge: null, push: false },
    ]);
  });
});
