import { type InboxAttentionLevel } from 'twenty-shared/ai';

type InboxAttentionCount = {
  count: number;
  level: InboxAttentionLevel;
};

export type InboxAttentionSummary = {
  total: InboxAttentionCount;
  triage: InboxAttentionCount;
  channels: (InboxAttentionCount & { channelId: string })[];
  directMessages: { threadId: string; level: InboxAttentionLevel }[];
};
