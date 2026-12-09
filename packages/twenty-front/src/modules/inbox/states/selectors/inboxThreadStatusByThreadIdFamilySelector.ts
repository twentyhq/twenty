import { isDefined } from 'twenty-shared/utils';
import {
  type AgentChatThreadInboxStatus,
  getInboxThreadChannelStatus,
  type InboxThreadChannelStatus,
} from 'twenty-shared/ai';

import { aiChatThreadInboxStatusFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadInboxStatusFamilySelector';
import { aiChatThreadRecordFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadRecordFamilySelector';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

type InboxThreadInboxStatusByThreadIdFamilyKey = {
  threadIds: string[];
  channelId?: string | null;
  isInChannelView?: boolean;
};

const CHANNEL_STATUS_SCOPES: Record<
  InboxThreadChannelStatus,
  AgentChatThreadInboxStatus['scope']
> = {
  OPEN: 'INBOX',
  SNOOZED: 'SNOOZED',
  DONE: 'ARCHIVED',
};

export const inboxThreadStatusByThreadIdFamilySelector =
  createAtomFamilySelector<
    Record<string, AgentChatThreadInboxStatus>,
    InboxThreadInboxStatusByThreadIdFamilyKey
  >({
    key: 'inboxThreadStatusByThreadIdFamilySelector',
    get:
      ({
        threadIds,
        channelId,
        isInChannelView = false,
      }: InboxThreadInboxStatusByThreadIdFamilyKey) =>
      ({ get }) =>
        Object.fromEntries(
          threadIds.map((threadId) => {
            const inboxStatus = get(
              aiChatThreadInboxStatusFamilySelector,
              threadId,
            );
            const thread = get(aiChatThreadRecordFamilySelector, threadId);

            const isChannelCopy = isInChannelView
              ? isDefined(thread?.channelId)
              : isDefined(channelId) && thread?.channelId === channelId;

            if (!isDefined(thread) || !isChannelCopy) {
              return [threadId, inboxStatus];
            }

            return [
              threadId,
              {
                ...inboxStatus,
                scope:
                  CHANNEL_STATUS_SCOPES[getInboxThreadChannelStatus(thread)],
                isChannelCopy: true,
              },
            ];
          }),
        ),
    areEqual: isDeeplyEqual,
  });
