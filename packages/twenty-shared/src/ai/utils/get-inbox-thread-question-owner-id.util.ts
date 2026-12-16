import { type InboxThreadFacts } from '@/ai/types/InboxThreadFacts';

export const getInboxThreadQuestionOwnerId = ({
  assigneeId,
  ownerWorkspaceMemberId,
}: Pick<InboxThreadFacts, 'assigneeId' | 'ownerWorkspaceMemberId'>) =>
  assigneeId ?? ownerWorkspaceMemberId;
