import { type InboxAttentionPreferences } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type InboxAttentionPreferencesFragmentFragment } from '~/generated-metadata/graphql';

export const buildInboxAttentionPreferences = ({
  member,
}: Pick<
  InboxAttentionPreferencesFragmentFragment,
  'member'
>): InboxAttentionPreferences => ({
  member: Object.fromEntries(
    member.map(({ key, badge, push }) => [
      key,
      {
        ...(isDefined(badge) && { badge }),
        ...(isDefined(push) && { push }),
      },
    ]),
  ),
});
