import { isNonEmptyString } from '@sniptt/guards';
import { type ProposeToolCallToolResult } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { getApprovalOutcome } from '../../utils/agent-chat/getApprovalOutcome';

type ApprovalOutcomeProps = {
  result: ProposeToolCallToolResult;
};

export const ApprovalOutcome = ({ result }: ApprovalOutcomeProps) => {
  const outcome = getApprovalOutcome(result.status);

  if (!isDefined(outcome)) {
    return null;
  }

  const reason = isNonEmptyString(result.error)
    ? result.error
    : outcome.defaultReason;

  return (
    <div className="approval-outcome" data-status={result.status}>
      <div className="approval-outcome-line">
        {outcome.icon}
        <span>
          {outcome.label} · {result.proposal.toolLabel}
        </span>
      </div>
      {isNonEmptyString(reason) && (
        <p className="approval-outcome-error">{reason}</p>
      )}
    </div>
  );
};
