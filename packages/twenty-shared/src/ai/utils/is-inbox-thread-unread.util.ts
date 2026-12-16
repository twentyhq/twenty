import { type InboxThreadFacts } from '@/ai/types/InboxThreadFacts';
import { isDefined } from '@/utils/validation/isDefined';

export const isInboxThreadUnread = ({
  lastActivityAt,
  participant,
}: Pick<InboxThreadFacts, 'lastActivityAt' | 'participant'>): boolean =>
  isDefined(lastActivityAt) &&
  (!isDefined(participant.lastReadAt) ||
    new Date(lastActivityAt) > new Date(participant.lastReadAt));
