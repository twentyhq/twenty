import { type AgentChatInboxState } from '@/ai/types/AgentChatInboxState';

export type InboxThreadFacts = {
  workspaceMemberId: string;
  channelId: string | null;
  channelArchivedAt: string | null;
  channelSnoozedUntil: string | null;
  lastActivityAt: string | null;
  pendingQuestionMessageId: string | null;
  assigneeId: string | null;
  ownerWorkspaceMemberId: string | null;
  directMessageWorkspaceMemberIds: string[];
  participant: AgentChatInboxState;
};
