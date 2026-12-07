import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { type ReasoningUIPart } from 'ai';
import { IconCpu, ThinkingOrbitLoaderIcon } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { LazyMarkdownRenderer } from '@/ai-chat/message-content/components/LazyMarkdownRenderer';
import { StyledParagraph } from '@/ai-chat/message-content/components/LazyMarkdownRendererStyledComponents';
import { ThinkingStepRowLayout } from '@/ai-chat/thinking-steps/components/ThinkingStepRowLayout';
import { getReasoningStepLabel } from '@/ai-chat/thinking-steps/utils/getReasoningStepLabel';

const StyledReasoningText = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.regular};
  line-height: ${themeCssVariables.text.lineHeight.lg};

  ${StyledParagraph} {
    white-space: pre-line;
  }
`;

type ThinkingReasoningStepRowProps = {
  isActive: boolean;
  part: ReasoningUIPart;
};

export const ThinkingReasoningStepRow = ({
  isActive,
  part,
}: ThinkingReasoningStepRowProps) => {
  const theme = useTheme();

  return (
    <ThinkingStepRowLayout
      icon={
        isActive ? (
          <ThinkingOrbitLoaderIcon size={theme.icon.size.sm} />
        ) : (
          <IconCpu size={theme.icon.size.sm} />
        )
      }
      label={getReasoningStepLabel({ text: part.text, isActive })}
      isActive={isActive}
      details={
        isNonEmptyString(part.text.trim()) ? (
          <StyledReasoningText>
            <LazyMarkdownRenderer text={part.text} />
          </StyledReasoningText>
        ) : undefined
      }
    />
  );
};
