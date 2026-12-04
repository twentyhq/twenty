import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type ProposedToolCall } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { IconApps } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

import { ChatFrontComponentPreviewContent } from '@/ai-chat/tool-calls/components/ChatFrontComponentPreviewContent';
import { ChatToolCallApprovalCardLayout } from '@/ai-chat/tool-calls/components/ChatToolCallApprovalCardLayout';
import { useAiChatFrontComponentPreview } from '@/ai-chat/tool-calls/hooks/useAiChatFrontComponentPreview';
import { useAnswerToolCallApproval } from '@/ai-chat/tool-calls/hooks/useAnswerToolCallApproval';

type AiChatToolCallApprovalFrontComponentCardProps = {
  toolCallId: string;
  proposal: ProposedToolCall;
  isActive: boolean;
};

export const ChatToolCallApprovalFrontComponentCard = ({
  toolCallId,
  proposal,
  isActive,
}: AiChatToolCallApprovalFrontComponentCardProps) => {
  const approval = useAnswerToolCallApproval({ toolCallId, proposal });

  const draftId = isNonEmptyString(proposal.arguments.draftId)
    ? proposal.arguments.draftId
    : '';

  return isActive ? (
    <AiChatToolCallApprovalFrontComponentContent
      key={draftId}
      draftId={draftId}
      proposal={proposal}
      approval={approval}
    />
  ) : null;
};

type AiChatToolCallApprovalFrontComponentContentProps = {
  draftId: string;
  proposal: ProposedToolCall;
  approval: ReturnType<typeof useAnswerToolCallApproval>;
};

const AiChatToolCallApprovalFrontComponentContent = ({
  draftId,
  proposal,
  approval,
}: AiChatToolCallApprovalFrontComponentContentProps) => {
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
    <ChatToolCallApprovalCardLayout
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
        <ChatFrontComponentPreviewContent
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
    </ChatToolCallApprovalCardLayout>
  );
};
