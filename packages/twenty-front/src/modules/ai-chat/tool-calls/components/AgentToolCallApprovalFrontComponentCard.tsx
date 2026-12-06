import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type ProposedToolCall } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { IconApps } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

import { AgentFrontComponentPreviewContent } from '@/ai-chat/tool-calls/components/AgentFrontComponentPreviewContent';
import { AgentToolCallApprovalCardLayout } from '@/ai-chat/tool-calls/components/AgentToolCallApprovalCardLayout';
import { useAiChatFrontComponentPreview } from '@/ai-chat/tool-calls/hooks/useAiChatFrontComponentPreview';
import { useAnswerToolCallApproval } from '@/ai-chat/tool-calls/hooks/useAnswerToolCallApproval';

type AgentToolCallApprovalFrontComponentCardProps = {
  toolCallId: string;
  proposal: ProposedToolCall;
  isActive: boolean;
};

export const AgentToolCallApprovalFrontComponentCard = ({
  toolCallId,
  proposal,
  isActive,
}: AgentToolCallApprovalFrontComponentCardProps) => {
  const approval = useAnswerToolCallApproval({ toolCallId, proposal });

  const draftId = isNonEmptyString(proposal.arguments.draftId)
    ? proposal.arguments.draftId
    : '';

  return isActive ? (
    <AgentToolCallApprovalFrontComponentContent
      key={draftId}
      draftId={draftId}
      proposal={proposal}
      approval={approval}
    />
  ) : null;
};

type AgentToolCallApprovalFrontComponentContentProps = {
  draftId: string;
  proposal: ProposedToolCall;
  approval: ReturnType<typeof useAnswerToolCallApproval>;
};

const AgentToolCallApprovalFrontComponentContent = ({
  draftId,
  proposal,
  approval,
}: AgentToolCallApprovalFrontComponentContentProps) => {
  const { t } = useLingui();
  const {
    preview,
    error,
    isRendered,
    loadPreview,
    reportPreviewError,
    reportPreviewRendered,
  } = useAiChatFrontComponentPreview(draftId);
  const { pendingResponse, isAnswering, approve, reject } = approval;
  const canLoadPreview = isNonEmptyString(draftId);
  const canApprove =
    canLoadPreview && preview?.isCurrent && isRendered && !isDefined(error);

  return (
    <AgentToolCallApprovalCardLayout
      title={proposal.toolLabel}
      Icon={IconApps}
      actions={
        <>
          <Button
            size="sm"
            disabled={isAnswering}
            loading={pendingResponse?.decision === 'reject'}
            onClick={reject}
          >
            {t`Skip`}
          </Button>
          <Button
            size="sm"
            variant="solid"
            color="accent"
            disabled={isAnswering || !canApprove}
            loading={pendingResponse?.decision === 'approve'}
            onClick={() => approve({ arguments: proposal.arguments })}
          >
            {t`Publish`}
          </Button>
        </>
      }
    >
      {canLoadPreview ? (
        <AgentFrontComponentPreviewContent
          draftId={draftId}
          preview={preview}
          error={error}
          isRendered={isRendered}
          loadPreview={loadPreview}
          reportPreviewError={reportPreviewError}
          reportPreviewRendered={reportPreviewRendered}
        />
      ) : (
        <span role="alert">{t`Could not load preview.`}</span>
      )}
    </AgentToolCallApprovalCardLayout>
  );
};
