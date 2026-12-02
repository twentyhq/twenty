import { isNonEmptyArray } from '@sniptt/guards';
import { type ProposeToolCallToolResult } from 'twenty-shared/ai';
import { IconCheck, IconShield } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { isDefined } from 'twenty-shared/utils';

import { i18n } from '../../shared/i18n';
import { EMAIL_TOOL_NAMES } from '../../constants/EMAIL_TOOL_NAMES';
import { OUTLOOK_HANDOFF_FEEDBACK } from '../../constants/OUTLOOK_HANDOFF_FEEDBACK';
import { formatTargetRecords } from '../../utils/agent-chat/formatTargetRecords';
import { getComposeMessageItem } from '../../utils/email/getComposeMessageItem';
import { canOpenEmailProposalInOutlook } from '../../utils/email/openEmailProposalInOutlook';
import { getAlternativeToolLabel } from '../../utils/agent-chat/getAlternativeToolLabel';
import { useProposalTargetRecords } from '../../hooks/useProposalTargetRecords';
import { useResolvedProposalFields } from '../../hooks/useResolvedProposalFields';
import { ApprovalOutcome } from './ApprovalOutcome';
import { OpenInOutlookButton } from './OpenInOutlookButton';

type ToolCallApprovalCardProps = {
  result: ProposeToolCallToolResult;
  isAnswerDisabled: boolean;
  onApprove: (toolName?: string) => void;
  onReject: (feedback?: string) => void;
};

const PendingApprovalCard = ({
  result: { proposal },
  isAnswerDisabled,
  onApprove,
  onReject,
}: ToolCallApprovalCardProps) => {
  const { fields, errorMessage: fieldsErrorMessage } =
    useResolvedProposalFields(proposal);
  const targetRecords = useProposalTargetRecords(proposal);
  const alternatives = (proposal.alternativeToolNames ?? []).flatMap(
    (toolName) => {
      const label = getAlternativeToolLabel(toolName);

      return isDefined(label) ? [{ toolName, label }] : [];
    },
  );

  return (
    <section className="approval-card" aria-label={proposal.toolLabel}>
      <header className="approval-card-header">
        <IconShield size={16} />
        <span>{i18n._('Approval needed')}</span>
      </header>
      <div className="approval-card-body">
        <strong>{proposal.toolLabel}</strong>
        <p className="muted">{proposal.summary}</p>
        {(isDefined(targetRecords) || isNonEmptyArray(fields)) && (
          <dl className="approval-card-fields">
            {isDefined(targetRecords) && (
              <div>
                <dt>{i18n._('Applies to')}</dt>
                <dd data-empty={targetRecords.status !== 'loaded' || undefined}>
                  {targetRecords.status === 'loading' && i18n._('Loading…')}
                  {targetRecords.status === 'failed' &&
                    i18n._('Could not load the records: {reason}', {
                      reason: targetRecords.errorMessage,
                    })}
                  {targetRecords.status === 'loaded' &&
                    formatTargetRecords(targetRecords.data)}
                </dd>
              </div>
            )}
            {fields.map(({ key, groupLabel, label, value, isEmpty }, index) => (
              <div key={key}>
                {isDefined(groupLabel) &&
                  groupLabel !== fields[index - 1]?.groupLabel && (
                    <dt className="approval-card-group">{groupLabel}</dt>
                  )}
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
        {EMAIL_TOOL_NAMES.includes(proposal.toolName) &&
          canOpenEmailProposalInOutlook() && (
            <div className="approval-card-outlook">
              <OpenInOutlookButton
                proposalArguments={proposal.arguments}
                isDisabled={isAnswerDisabled}
                onOpened={() => onReject(OUTLOOK_HANDOFF_FEEDBACK)}
              />
              <span className="muted">
                {isDefined(getComposeMessageItem())
                  ? i18n._(
                      'Puts it into the draft you are writing, and declines it here. Approve instead runs it from Twenty with your access.',
                    )
                  : i18n._(
                      'Opens it in Outlook for you to edit and send, and declines it here. Approve instead runs it from Twenty with your access.',
                    )}
              </span>
            </div>
          )}
      </div>
      <footer className="approval-card-actions">
        <Button
          variant="ghost"
          size="sm"
          disabled={isAnswerDisabled}
          onClick={() => onReject()}
        >
          {i18n._('Reject')}
        </Button>
        {alternatives.map(({ toolName, label }) => (
          <Button
            key={toolName}
            variant="outline"
            size="sm"
            disabled={isAnswerDisabled}
            onClick={() => onApprove(toolName)}
          >
            {label}
          </Button>
        ))}
        <Button
          variant="solid"
          color="accent"
          size="sm"
          startIcon={<IconCheck />}
          disabled={isAnswerDisabled}
          onClick={() => onApprove()}
        >
          {i18n._('Approve')}
        </Button>
      </footer>
    </section>
  );
};

export const ToolCallApprovalCard = (props: ToolCallApprovalCardProps) =>
  props.result.status === 'pending' ? (
    <PendingApprovalCard {...props} />
  ) : (
    <ApprovalOutcome result={props.result} />
  );
