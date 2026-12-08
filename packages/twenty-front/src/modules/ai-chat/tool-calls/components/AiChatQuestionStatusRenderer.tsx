import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type DynamicToolUIPart, type ToolUIPart } from 'ai';
import {
  type AskQuestionsToolResult,
  type AskQuestionToolResult,
  getChatReferencePlainText,
} from 'twenty-shared/ai';
import { IconHelpCircle } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { ThinkingStepRowLayout } from '@/ai-chat/thinking-steps/components/ThinkingStepRowLayout';
import { AiChatAskStatusRow } from '@/ai-chat/tool-calls/components/AiChatAskStatusRow';
import { AiChatQuestionAnsweredDetails } from '@/ai-chat/tool-calls/components/AiChatQuestionAnsweredDetails';
import { useAiChatTeammateDeciderName } from '@/ai-chat/tool-calls/hooks/useAiChatTeammateDeciderName';
import { TextWithChatReferences } from '@/ai-chat/message-content/components/TextWithChatReferences';
import { getAnsweredQuestionsRowLabel } from '@/ai-chat/tool-calls/utils/getAnsweredQuestionsRowLabel';
import { getAskedQuestionEntries } from '@/ai-chat/tool-calls/utils/getAskedQuestionEntries';

const StyledAnsweredQuestion = styled.div`
  padding-bottom: ${themeCssVariables.spacing[1]};

  & [data-thinking-step-row] > button:is(:hover, :focus-visible) {
    --thinking-step-prefix-color: ${themeCssVariables.font.color.primary};
    color: ${themeCssVariables.font.color.secondary};
  }
`;

export const AiChatQuestionStatusRenderer = ({
  toolPart,
  isStreaming,
}: {
  toolPart: ToolUIPart | DynamicToolUIPart;
  isStreaming: boolean;
}) => {
  const { t } = useLingui();
  const theme = useTheme();

  const result = (
    toolPart.output as {
      result?: AskQuestionToolResult | AskQuestionsToolResult;
    } | null
  )?.result;
  const teammateDeciderName = useAiChatTeammateDeciderName(
    result?.decidedByWorkspaceMemberId,
  );
  const status = result?.status ?? 'pending';
  const entries = getAskedQuestionEntries(result);

  if (status === 'pending') {
    if (entries.length !== 1) {
      return (
        <AiChatAskStatusRow
          Icon={IconHelpCircle}
          message={t`Asking questions...`}
          isShimmering={isStreaming}
        />
      );
    }

    const pendingQuestion = entries[0].question.question;

    return (
      <AiChatAskStatusRow
        Icon={IconHelpCircle}
        message={
          isStreaming ? (
            getChatReferencePlainText(pendingQuestion)
          ) : (
            <TextWithChatReferences text={pendingQuestion} />
          )
        }
        isShimmering={isStreaming}
      />
    );
  }

  if (status === 'skipped') {
    return (
      <AiChatAskStatusRow
        Icon={IconHelpCircle}
        message={
          entries.length > 1 ? t`Questions skipped` : t`Question skipped`
        }
        isShimmering={false}
      />
    );
  }

  const { labelPrefix, summary } = getAnsweredQuestionsRowLabel({
    questions: entries.map(({ question }) => question),
    teammateDeciderName,
  });

  return (
    <StyledAnsweredQuestion>
      <ThinkingStepRowLayout
        shouldAlignWithAvatar
        icon={
          <IconHelpCircle
            size={theme.icon.size.sm}
            color={`var(--thinking-step-prefix-color, ${themeCssVariables.font.color.secondary})`}
          />
        }
        labelPrefix={labelPrefix}
        label={summary}
        isActive={false}
        details={<AiChatQuestionAnsweredDetails entries={entries} />}
      />
    </StyledAnsweredQuestion>
  );
};
