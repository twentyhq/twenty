import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type ProposedToolCall } from 'twenty-shared/ai';
import { PageLayoutType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { IconApps } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

import { AiChatFrontComponentPreviewContent } from '@/ai-chat/tool-calls/components/AiChatFrontComponentPreviewContent';
import { AiChatToolCallApprovalCardLayout } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalCardLayout';
import { useAiChatFrontComponentPreview } from '@/ai-chat/tool-calls/hooks/useAiChatFrontComponentPreview';
import { useAnswerToolCallApproval } from '@/ai-chat/tool-calls/hooks/useAnswerToolCallApproval';

type AiChatToolCallApprovalFrontComponentCardProps = {
  toolCallId: string;
  proposal: ProposedToolCall;
  isActive: boolean;
};

export const AiChatToolCallApprovalFrontComponentCard = ({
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

  const getHint = () => {
    if (!isDefined(preview)) {
      return t`Sample data`;
    }

    return preview.pageLayoutType === PageLayoutType.DASHBOARD
      ? t`Dashboard widget · Sample data`
      : t`Record page widget · Sample data`;
  };

  return (
    <AiChatToolCallApprovalCardLayout
      title={t`Publish component`}
      Icon={IconApps}
      hint={canLoadPreview ? getHint() : undefined}
      isContentBoxed={false}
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
        <AiChatFrontComponentPreviewContent
          draftId={draftId}
          isFramed={false}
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
    </AiChatToolCallApprovalCardLayout>
  );
};
