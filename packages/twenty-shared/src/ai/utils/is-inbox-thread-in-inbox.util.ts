import { type InboxThreadFacts } from '@/ai/types/InboxThreadFacts';
import { getInboxThreadStatus } from '@/ai/utils/get-inbox-thread-status.util';

export const isInboxThreadInInbox = ({
  lastActivityAt,
  participant,
}: Pick<InboxThreadFacts, 'lastActivityAt' | 'participant'>): boolean =>
  getInboxThreadStatus({ lastActivityAt, participant }).scope === 'INBOX';
