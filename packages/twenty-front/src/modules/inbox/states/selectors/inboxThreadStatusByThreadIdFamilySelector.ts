import { type InboxThreadStatus } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { aiChatThreadInboxStatusFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadInboxStatusFamilySelector';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

type InboxThreadStatusByThreadIdFamilyKey = {
  threadIds: string[];
  channelViewThreadScope: InboxThreadStatus['scope'] | null;
};

export const inboxThreadStatusByThreadIdFamilySelector =
  createAtomFamilySelector<
    Record<string, InboxThreadStatus>,
    InboxThreadStatusByThreadIdFamilyKey
  >({
    key: 'inboxThreadStatusByThreadIdFamilySelector',
    get:
      ({ threadIds, channelViewThreadScope }) =>
      ({ get }) =>
        Object.fromEntries(
          threadIds.map((threadId) => {
            const inboxStatus = get(
              aiChatThreadInboxStatusFamilySelector,
              threadId,
            );

            if (!isDefined(channelViewThreadScope)) {
              return [threadId, inboxStatus];
            }

            return [
              threadId,
              {
                ...inboxStatus,
                scope: channelViewThreadScope,
                isChannelCopy: true,
              },
            ];
          }),
        ),
    areEqual: isDeeplyEqual,
  });
