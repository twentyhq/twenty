import { useLingui } from '@lingui/react/macro';
import { isString } from '@sniptt/guards';
import {
  type ApplicationProposal,
  type ProposedToolCall,
} from 'twenty-shared/ai';
import { IconApps, IconLock, IconSettings, IconTrash } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

import { AiChatToolCallApprovalApplicationDetails } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalApplicationDetails';
import { AiChatToolCallApprovalCardLayout } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalCardLayout';
import { useAnswerToolCallApproval } from '@/ai-chat/tool-calls/hooks/useAnswerToolCallApproval';

type AiChatToolCallApprovalApplicationCardProps = {
  toolCallId: string;
  proposal: Extract<ProposedToolCall, { template: 'application' }>;
};

export const AiChatToolCallApprovalApplicationCard = ({
  toolCallId,
  proposal,
}: AiChatToolCallApprovalApplicationCardProps) => {
  const { t } = useLingui();
  const { pendingResponse, isAnswering, approve, reject } =
    useAnswerToolCallApproval({ toolCallId, proposal });
  const { application } = proposal;
  const { name } = application;

  const getCopy = (action: ApplicationProposal['action']) => {
    switch (action) {
      case 'install':
        return {
          title: t`Install ${name}`,
          Icon: IconApps,
          approveLabel: t`Install`,
          rejectLabel: t`Not now`,
        };
      case 'uninstall':
        return {
          title: t`Uninstall ${name}`,
          Icon: IconTrash,
          approveLabel: t`Uninstall`,
          rejectLabel: t`Keep it`,
        };
      case 'updateVariable':
        return {
          title: t`Change ${name} setting`,
          Icon: IconSettings,
          approveLabel: t`Save`,
          rejectLabel: t`Skip`,
        };
      case 'approvePermissions':
        return {
          title: t`Approve ${name} permissions`,
          Icon: IconLock,
          approveLabel: t`Approve`,
          rejectLabel: t`Not now`,
        };
    }
  };

  const { title, Icon, approveLabel, rejectLabel } = getCopy(
    application.action,
  );
  const isUninstall = application.action === 'uninstall';
  const proposedValue = proposal.arguments.value;

  return (
    <AiChatToolCallApprovalCardLayout
      title={title}
      Icon={Icon}
      hint={proposal.summary}
      actions={
        <>
          <Button
            size="sm"
            disabled={isAnswering}
            loading={pendingResponse?.decision === 'reject'}
            onClick={reject}
          >
            {rejectLabel}
          </Button>
          <Button
            size="sm"
            variant={isUninstall ? 'outline' : 'solid'}
            color={isUninstall ? 'danger' : 'accent'}
            disabled={isAnswering}
            loading={pendingResponse?.decision === 'approve'}
            onClick={() => approve({ arguments: proposal.arguments })}
          >
            {approveLabel}
          </Button>
        </>
      }
    >
      <AiChatToolCallApprovalApplicationDetails
        application={application}
        proposedValue={isString(proposedValue) ? proposedValue : undefined}
      />
    </AiChatToolCallApprovalCardLayout>
  );
};
