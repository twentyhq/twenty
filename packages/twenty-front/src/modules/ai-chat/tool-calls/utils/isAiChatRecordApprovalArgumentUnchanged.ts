import { isDefined } from 'twenty-shared/utils';

import { type AiChatPendingRecordApproval } from '@/ai-chat/tool-calls/types/AiChatPendingRecordApproval';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const isAiChatRecordApprovalArgumentUnchanged = ({
  proposal,
  argumentName,
}: {
  proposal: AiChatPendingRecordApproval['proposal'];
  argumentName: string;
}) =>
  proposal.template === 'recordUpdate' &&
  isDefined(proposal.currentValues) &&
  argumentName in proposal.currentValues &&
  isDeeplyEqual(
    proposal.arguments[argumentName],
    proposal.currentValues[argumentName],
  );
