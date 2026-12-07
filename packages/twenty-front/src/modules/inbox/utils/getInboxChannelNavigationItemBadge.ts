import { isDefined } from 'twenty-shared/utils';

import { type InboxAttentionCount } from '@/inbox/types/InboxAttentionCount';
import { type InboxChannelSummary } from '@/inbox/types/InboxChannelSummary';
import {
  AgentChatChannelThreadStatus,
  InboxAttentionLevel,
} from '~/generated-metadata/graphql';

export const getInboxChannelNavigationItemBadge = ({
  channelStatus,
  summary,
  attention,
}: {
  channelStatus: AgentChatChannelThreadStatus;
  summary: InboxChannelSummary | undefined;
  attention: InboxAttentionCount | undefined;
}): InboxAttentionCount | undefined => {
  switch (channelStatus) {
    case AgentChatChannelThreadStatus.OPEN:
      return attention;
    case AgentChatChannelThreadStatus.SNOOZED:
      return isDefined(summary)
        ? { count: summary.snoozedCount, level: InboxAttentionLevel.NONE }
        : undefined;
    case AgentChatChannelThreadStatus.DONE:
      return isDefined(summary)
        ? { count: summary.doneCount, level: InboxAttentionLevel.NONE }
        : undefined;
  }
};
