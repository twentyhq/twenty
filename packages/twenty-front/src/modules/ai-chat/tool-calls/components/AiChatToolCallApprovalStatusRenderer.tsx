import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type DynamicToolUIPart, type ToolUIPart } from 'ai';
import {
  type ProposeToolCallToolResult,
  type ProposeToolCallToolStatus,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { IconAlertTriangle, IconMail, IconTool } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { themeCssVariables } from 'twenty-ui/theme';

import { ThinkingStepRowLayout } from '@/ai-chat/thinking-steps/components/ThinkingStepRowLayout';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { AiChatAskStatusRow } from '@/ai-chat/tool-calls/components/AiChatAskStatusRow';
import { AiChatToolCallApprovalDecidedDetails } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalDecidedDetails';
import { StyledAiChatAskStatusDetail } from '@/ai-chat/tool-calls/components/StyledAiChatAskStatusDetail';
import { useIsAiChatToolCallAskedInComposer } from '@/ai-chat/tool-calls/hooks/useIsAiChatToolCallAskedInComposer';
import { TextWithChatReferences } from '@/ai-chat/message-content/components/TextWithChatReferences';
import { getChatReferencePlainText } from '@/ai-chat/message-content/utils/getChatReferencePlainText';
import { getAiChatSenderLabel } from '@/ai-chat/utils/getAiChatSenderLabel';
import { useToolDisplayContext } from '@/ai/hooks/useToolDisplayContext';
import { getToolIcon } from '@/ai/utils/getToolIcon';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const IS_FAILURE_BY_DECIDED_APPROVAL_STATUS = {
  queued: false,
  running: false,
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
  const isAskedInComposer = useIsAiChatToolCallAskedInComposer(
    toolPart.toolCallId,
  );
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );
  const { indexByName } = useToolDisplayContext();
  const { getIcons } = useIcons();

  if (isAskedInComposer) {
    return null;
  }

  const output = toolPart.output as
    | { result?: ProposeToolCallToolResult; error?: string }
    | null
    | undefined;
  const result = output?.result;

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

  const { status, proposal, decidedByWorkspaceMemberId } = result;
  const isDecidedByTeammate =
    isDefined(decidedByWorkspaceMemberId) &&
    decidedByWorkspaceMemberId !== currentWorkspaceMember?.id;
  const teammateDeciderName = isDecidedByTeammate
    ? getAiChatSenderLabel({
        sender: currentWorkspaceMembers.find(
          (member) => member.id === decidedByWorkspaceMemberId,
        ),
        isCurrentWorkspaceMember: false,
      })
    : undefined;

  if (isDecidedApprovalStatus(status)) {
    const hasFailed = IS_FAILURE_BY_DECIDED_APPROVAL_STATUS[status];
    const decidedProposal = result.approvedProposal ?? proposal;
    const decidedDetailByStatus: Record<
      DecidedApprovalStatus,
      string | undefined
    > = isDecidedByTeammate
      ? {
          queued: t`Approved by ${teammateDeciderName}, runs once every request is answered`,
          running: t`Running...`,
          approved: t`Approved by ${teammateDeciderName}`,
          rejected: t`Rejected by ${teammateDeciderName}`,
          failed: t`Failed, approved by ${teammateDeciderName}`,
          conflict: t`Not run: the record changed after ${teammateDeciderName} approved`,
        }
      : {
          queued: t`Approved, runs once every request is answered`,
          running: t`Running...`,
          approved: undefined,
          rejected: t`Rejected`,
          failed: t`Failed`,
          conflict: t`Not run: the record changed`,
        };
    const ToolIcon = getToolIcon({
      input: decidedProposal.arguments,
      toolName: decidedProposal.toolName,
      indexByName,
      icons: getIcons(),
    });

    return (
      <ThinkingStepRowLayout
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
        label={getChatReferencePlainText(decidedProposal.summary)}
        detail={decidedDetailByStatus[status]}
        isActive={status === 'running'}
        isError={hasFailed}
        details={
          <AiChatToolCallApprovalDecidedDetails
            toolCallId={toolPart.toolCallId}
            result={{ ...result, proposal: decidedProposal }}
          />
        }
      />
    );
  }

  const messageByStatus: Record<
    Exclude<ProposeToolCallToolStatus, DecidedApprovalStatus>,
    string
  > = {
    pending: t`Waiting for your approval`,
    skipped: t`Cancelled`,
  };

  return (
    <AiChatAskStatusRow
      Icon={proposal.template === 'email' ? IconMail : IconTool}
      message={messageByStatus[status]}
      isShimmering={isStreaming && status === 'pending'}
    >
      {isNonEmptyString(proposal.summary) && (
        <StyledAiChatAskStatusDetail>
          <TextWithChatReferences text={proposal.summary} />
        </StyledAiChatAskStatusDetail>
      )}
    </AiChatAskStatusRow>
  );
};
