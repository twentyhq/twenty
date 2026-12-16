import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type DynamicToolUIPart, type ToolUIPart } from 'ai';
import {
  getChatReferencePlainText,
  type ProposeToolCallToolResult,
  type ProposeToolCallToolStatus,
  type ProposedToolCall,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import {
  IconAlertTriangle,
  IconApps,
  IconMail,
  IconTool,
} from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { themeCssVariables } from 'twenty-ui/theme';

import { ThinkingStepRowLayout } from '@/ai-chat/thinking-steps/components/ThinkingStepRowLayout';
import { AiChatAskStatusRow } from '@/ai-chat/tool-calls/components/AiChatAskStatusRow';
import { AiChatToolCallApprovalDecidedDetails } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalDecidedDetails';
import { StyledAiChatAskStatusDetail } from '@/ai-chat/tool-calls/components/StyledAiChatAskStatusDetail';
import { useAiChatTeammateDeciderName } from '@/ai-chat/tool-calls/hooks/useAiChatTeammateDeciderName';
import { getProposedToolCallLabel } from '@/ai-chat/tool-calls/utils/getProposedToolCallLabel';
import { TextWithChatReferences } from '@/ai-chat/message-content/components/TextWithChatReferences';
import { useToolDisplayContext } from '@/ai/hooks/useToolDisplayContext';
import { getToolIcon } from '@/ai/utils/getToolIcon';

const getPendingIcon = (template: ProposedToolCall['template']) => {
  switch (template) {
    case 'email':
      return IconMail;
    case 'application':
      return IconApps;
    default:
      return IconTool;
  }
};

const IS_FAILURE_BY_DECIDED_APPROVAL_STATUS = {
  queued: false,
  running: false,
  skipped: false,
  approved: false,
  rejected: false,
  failed: true,
  conflict: true,
} as const satisfies Partial<Record<ProposeToolCallToolStatus, boolean>>;

type DecidedApprovalStatus = keyof typeof IS_FAILURE_BY_DECIDED_APPROVAL_STATUS;

const isDecidedApprovalStatus = (
  status: ProposeToolCallToolStatus,
): status is DecidedApprovalStatus =>
  status in IS_FAILURE_BY_DECIDED_APPROVAL_STATUS;

export const AiChatToolCallApprovalStatusRenderer = ({
  toolPart,
  isStreaming,
}: {
  toolPart: ToolUIPart | DynamicToolUIPart;
  isStreaming: boolean;
}) => {
  const { t } = useLingui();
  const { indexByName } = useToolDisplayContext();
  const { getIcons } = useIcons();

  const output = toolPart.output as
    | { result?: ProposeToolCallToolResult; error?: string }
    | null
    | undefined;
  const result = output?.result;
  const teammateDeciderName = useAiChatTeammateDeciderName(
    result?.decidedByWorkspaceMemberId,
  );

  if (!isDefined(result)) {
    const hasFailedToPropose =
      toolPart.state === 'output-error' || isDefined(output);

    if (!hasFailedToPropose) {
      return (
        <AiChatAskStatusRow
          Icon={IconTool}
          message={t`Preparing an action to approve...`}
          isShimmering={isStreaming}
        />
      );
    }

    const proposeErrorText =
      toolPart.state === 'output-error' ? toolPart.errorText : output?.error;

    return (
      <AiChatAskStatusRow
        Icon={IconTool}
        message={t`Could not be proposed`}
        isShimmering={false}
      >
        {isNonEmptyString(proposeErrorText) && (
          <StyledAiChatAskStatusDetail>
            <TextWithChatReferences text={proposeErrorText} />
          </StyledAiChatAskStatusDetail>
        )}
      </AiChatAskStatusRow>
    );
  }

  const { status, proposal } = result;

  if (isDecidedApprovalStatus(status)) {
    const hasFailed = IS_FAILURE_BY_DECIDED_APPROVAL_STATUS[status];
    const decidedDetailByStatus: Record<
      DecidedApprovalStatus,
      string | undefined
    > = isDefined(teammateDeciderName)
      ? {
          queued: t`Approved by ${teammateDeciderName}, runs once every request is answered`,
          running: t`Running...`,
          skipped: t`Cancelled`,
          approved: t`Approved by ${teammateDeciderName}`,
          rejected: t`Rejected by ${teammateDeciderName}`,
          failed: t`Failed, approved by ${teammateDeciderName}`,
          conflict: t`Not run: the record changed after ${teammateDeciderName} approved`,
        }
      : {
          queued: t`Approved, runs once every request is answered`,
          running: t`Running...`,
          skipped: t`Cancelled`,
          approved: undefined,
          rejected: t`Rejected`,
          failed: t`Failed`,
          conflict: t`Not run: the record changed`,
        };
    const ToolIcon = getToolIcon({
      input: proposal.arguments,
      toolName: proposal.toolName,
      indexByName,
      icons: getIcons(),
    });

    return (
      <ThinkingStepRowLayout
        shouldAlignWithAvatar
        icon={
          hasFailed ? (
            <IconAlertTriangle
              size={14}
              color={themeCssVariables.font.color.danger}
            />
          ) : (
            <ToolIcon size={14} />
          )
        }
        label={
          proposal.template === 'email'
            ? getProposedToolCallLabel(proposal)
            : getChatReferencePlainText(proposal.summary)
        }
        detail={decidedDetailByStatus[status]}
        isActive={status === 'running'}
        isError={hasFailed}
        details={
          <AiChatToolCallApprovalDecidedDetails
            toolCallId={toolPart.toolCallId}
            result={result}
          />
        }
      />
    );
  }

  return (
    <AiChatAskStatusRow
      Icon={getPendingIcon(proposal.template)}
      message={t`Waiting for your approval`}
      isShimmering={isStreaming}
    >
      {isNonEmptyString(proposal.summary) && (
        <StyledAiChatAskStatusDetail>
          <TextWithChatReferences text={proposal.summary} />
        </StyledAiChatAskStatusDetail>
      )}
    </AiChatAskStatusRow>
  );
};
