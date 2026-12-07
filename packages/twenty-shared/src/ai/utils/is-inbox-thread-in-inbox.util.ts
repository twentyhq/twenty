import { type InboxThreadFacts } from '@/ai/types/InboxThreadFacts';
import { getAgentChatThreadInboxStatus } from '@/ai/utils/get-agent-chat-thread-inbox-status.util';

export const isInboxThreadInInbox = ({
  lastActivityAt,
  participant,
}: Pick<InboxThreadFacts, 'lastActivityAt' | 'participant'>): boolean =>
  getAgentChatThreadInboxStatus({ lastActivityAt, participant }).scope ===
  'INBOX';
