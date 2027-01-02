import groupBy from 'lodash.groupby';
import {
  InboxThreadConversationType,
  computeInboxThreadAttention,
  getInboxThreadChannelStatus,
  getLoudestInboxAttentionLevel,
  INBOX_ATTENTION_LEVEL,
  type InboxAttentionLevel,
  type InboxAttentionPreferences,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type InboxAttentionDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-attention.dto';
import { type InboxAttentionThread } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-attention-thread.type';

type InboxAttentionThreadLevel = InboxAttentionThread & {
  level: InboxAttentionLevel;
};

const countThreadLevels = (threadLevels: InboxAttentionThreadLevel[]) => ({
  count: threadLevels.length,
  level: getLoudestInboxAttentionLevel(threadLevels.map(({ level }) => level)),
});

const isDirectMessage = ({ conversationType }: InboxAttentionThreadLevel) =>
  conversationType === InboxThreadConversationType.DIRECT_MESSAGE;

export const buildInboxAttentionSummary = ({
  threads,
  preferences,
  accessibleChannelIds,
}: {
  threads: InboxAttentionThread[];
  preferences: InboxAttentionPreferences;
  accessibleChannelIds: string[];
}): Omit<InboxAttentionDTO, 'triageCounts'> => {
  const threadLevels = threads.flatMap((thread) => {
    const { level } = computeInboxThreadAttention({
      facts: thread.facts,
      preferences,
    });

    return level === INBOX_ATTENTION_LEVEL.NONE ? [] : [{ ...thread, level }];
  });

  const openThreadLevelsByChannelId = groupBy(
    threadLevels.filter(
      ({ facts }) =>
        isDefined(facts.channelId) &&
        getInboxThreadChannelStatus(facts) === 'OPEN',
    ),
    ({ facts }) => facts.channelId,
  );

  return {
    total: countThreadLevels(threadLevels),
    triage: countThreadLevels(
      threadLevels.filter((threadLevel) => !isDirectMessage(threadLevel)),
    ),
    channels: accessibleChannelIds.map((channelId) => ({
      channelId,
      ...countThreadLevels(openThreadLevelsByChannelId[channelId] ?? []),
    })),
    directMessages: threadLevels
      .filter(isDirectMessage)
      .map(({ threadId, level }) => ({ threadId, level })),
  };
};
