import { type InboxAttentionLevel } from 'twenty-shared/ai';

type InboxAttentionCount = {
  count: number;
  level: InboxAttentionLevel;
};

type InboxThreadAttentionLevel = {
  threadId: string;
  level: InboxAttentionLevel;
};

export type InboxAttentionSummary = {
  total: InboxAttentionCount;
  triage: InboxAttentionCount;
  channels: (InboxAttentionCount & { channelId: string })[];
  directMessages: InboxThreadAttentionLevel[];
  threads: InboxThreadAttentionLevel[];
};
