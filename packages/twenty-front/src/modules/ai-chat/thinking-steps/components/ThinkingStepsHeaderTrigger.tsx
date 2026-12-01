import { styled } from '@linaria/react';
import { motion, useReducedMotion } from 'framer-motion';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { themeCssVariables } from 'twenty-ui/theme';

import { ThinkingStepsChevron } from '@/ai-chat/thinking-steps/components/ThinkingStepsChevron';
import { ThinkingStepsStatus } from '@/ai-chat/thinking-steps/components/ThinkingStepsStatus';
import { type RenderAiChatAuthorHeader } from '@/ai-chat/thinking-steps/types/RenderAiChatAuthorHeader';
import { CHAT_MESSAGE_HEADER_HEIGHT } from '@/chat/constants/ChatMessageHeaderHeight';

import { EASE_OUT } from '@/ui/theme/constants/EaseOut';

const StyledHeaderTrigger = styled.div`
  border-radius: ${themeCssVariables.border.radius.sm};
  cursor: pointer;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  max-width: 100%;
  width: fit-content;

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.color.blue};
    outline-offset: 2px;
  }
`;

const StyledChevronSlot = styled(motion.span)`
  align-items: center;
  display: flex;
  height: ${CHAT_MESSAGE_HEADER_HEIGHT};
`;

type ThinkingStepsHeaderTriggerProps = {
  renderAuthorHeader: RenderAiChatAuthorHeader;
  isWorking: boolean;
  workingLabelKey: string;
  workingLabel: string;
  hasChevron: boolean;
};

export const ThinkingStepsHeaderTrigger = ({
  renderAuthorHeader,
  isWorking,
  workingLabelKey,
  workingLabel,
  hasChevron,
}: ThinkingStepsHeaderTriggerProps) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <Collapsible.Trigger
      nativeButton={false}
      onClick={(event) => {
        if (
          event.target instanceof Element &&
          event.target.closest('[data-thinking-duration]')
        ) {
          event.preventBaseUIHandler();
        }
      }}
      render={
        <StyledHeaderTrigger
          data-hover-card-ignore
          data-thinking-steps-trigger
        />
      }
    >
      {renderAuthorHeader({
        isWorking,
        status: isWorking ? (
          <ThinkingStepsStatus
            labelKey={workingLabelKey}
            label={workingLabel}
          />
        ) : undefined,
      })}
      {hasChevron && (
        <StyledChevronSlot
          layout={shouldReduceMotion ? false : 'position'}
          transition={{ duration: 0.1, ease: EASE_OUT }}
        >
          <ThinkingStepsChevron isShownOnHover />
        </StyledChevronSlot>
      )}
    </Collapsible.Trigger>
  );
};
