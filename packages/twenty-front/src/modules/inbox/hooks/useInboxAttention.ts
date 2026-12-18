import { useQuery } from '@apollo/client/react';
import { isDefined } from 'twenty-shared/utils';

import { type InboxAttentionCount } from '@/inbox/types/InboxAttentionCount';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import {
  FeatureFlagKey,
  GetInboxAttentionDocument,
  InboxAttentionLevel,
  PermissionFlagType,
} from '~/generated-metadata/graphql';

const EMPTY_INBOX_ATTENTION_COUNT: InboxAttentionCount = {
  count: 0,
  level: InboxAttentionLevel.NONE,
};

const EMPTY_INBOX_TRIAGE_COUNTS = {
  openCount: 0,
  needsInputCount: 0,
  mentionedCount: 0,
  assignedToMeCount: 0,
  assignedCount: 0,
  unassignedCount: 0,
};

export const useInboxAttention = () => {
  const hasAiPermission = useHasPermissionFlag(PermissionFlagType.AI);
  const isAiChatInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );
  const { data } = useQuery(GetInboxAttentionDocument, {
    skip: !hasAiPermission || !isAiChatInboxEnabled,
    fetchPolicy: 'cache-and-network',
  });

  const inboxAttention = data?.inboxAttention;
  const channels = inboxAttention?.channels ?? [];
  const directMessages = inboxAttention?.directMessages ?? [];
  const threads = inboxAttention?.threads ?? [];

  return {
    total: inboxAttention?.total ?? EMPTY_INBOX_ATTENTION_COUNT,
    triage: inboxAttention?.triage ?? EMPTY_INBOX_ATTENTION_COUNT,
    triageCounts: inboxAttention?.triageCounts ?? EMPTY_INBOX_TRIAGE_COUNTS,
    channels,
    directMessages,
    getChannelAttention: (channelId: string): InboxAttentionCount =>
      channels.find((channel) => channel.channelId === channelId) ??
      EMPTY_INBOX_ATTENTION_COUNT,
    getDirectMessageAttentionLevel: (threadId: string): InboxAttentionLevel =>
      directMessages.find(
        (directMessage) => directMessage.threadId === threadId,
      )?.level ?? InboxAttentionLevel.NONE,
    getThreadAttentionLevel: (threadId: string): InboxAttentionLevel =>
      threads.find((thread) => thread.threadId === threadId)?.level ??
      InboxAttentionLevel.NONE,
    isInboxAttentionLoaded: isDefined(data),
  };
};
