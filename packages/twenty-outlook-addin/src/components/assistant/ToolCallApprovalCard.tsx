import { isNonEmptyString } from '@sniptt/guards';
import { type ProposeToolCallToolResult } from 'twenty-shared/ai';
import {
  IconAlertTriangle,
  IconCheck,
  IconShield,
  IconX,
} from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { isDefined } from 'twenty-shared/utils';

import { i18n } from '../../shared/i18n';
import { useResolvedProposalFields } from '../../hooks/useResolvedProposalFields';

type ToolCallApprovalCardProps = {
  result: ProposeToolCallToolResult;
  isAnswerDisabled: boolean;
  onApprove: () => void;
  onReject: () => void;
};

const getOutcome = (status: ProposeToolCallToolResult['status']) => {
  switch (status) {
    case 'approved':
    case 'running':
      return { icon: <IconCheck size={14} />, label: i18n._('Approved') };
    case 'rejected':
      return { icon: <IconX size={14} />, label: i18n._('Rejected') };
    case 'failed':
    case 'conflict':
      return {
        icon: <IconAlertTriangle size={14} />,
        label: i18n._('Failed'),
      };
    case 'skipped':
      return { icon: <IconX size={14} />, label: i18n._('Skipped') };
    default:
      return null;
  }
};

export const ToolCallApprovalCard = ({
  result,
  isAnswerDisabled,
  onApprove,
  onReject,
}: ToolCallApprovalCardProps) => {
  const { proposal, status } = result;
  const outcome = getOutcome(status);
  const { fields, errorMessage: fieldsErrorMessage } =
    useResolvedProposalFields(proposal);

  if (isDefined(outcome)) {
    return (
      <div className="approval-outcome" data-status={status}>
        <div className="approval-outcome-line">
          {outcome.icon}
          <span>
            {outcome.label} · {proposal.toolLabel}
          </span>
        </div>
        {isNonEmptyString(result.error) && (
          <p className="approval-outcome-error">{result.error}</p>
        )}
      </div>
    );
  }

  return (
    <section className="approval-card" aria-label={proposal.toolLabel}>
      <header className="approval-card-header">
        <IconShield size={16} />
        <span>{i18n._('Approval needed')}</span>
      </header>
      <div className="approval-card-body">
        <strong>{proposal.toolLabel}</strong>
        <p className="muted">{proposal.summary}</p>
        {fields.length > 0 && (
          <dl className="approval-card-fields">
            {fields.map(({ name, label, value, isEmpty }) => (
              <div key={name}>
                <dt>{label}</dt>
                <dd data-empty={isEmpty || undefined}>{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {isDefined(fieldsErrorMessage) && (
          <p className="muted">
            {i18n._('Field names could not be loaded: {reason}', {
              reason: fieldsErrorMessage,
            })}
          </p>
        )}
      </div>
      <footer className="approval-card-actions">
        <Button
          variant="ghost"
          size="sm"
          disabled={isAnswerDisabled}
          onClick={onReject}
        >
          {i18n._('Reject')}
        </Button>
        <Button
          variant="solid"
          color="accent"
          size="sm"
          startIcon={<IconCheck />}
          disabled={isAnswerDisabled}
          onClick={onApprove}
        >
          {i18n._('Approve')}
        </Button>
      </footer>
    </section>
  );
};
