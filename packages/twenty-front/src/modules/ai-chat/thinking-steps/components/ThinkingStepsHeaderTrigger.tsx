import { styled } from '@linaria/react';
import { motion, useReducedMotion } from 'framer-motion';
import { type ReactNode } from 'react';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { themeCssVariables } from 'twenty-ui/theme';

import { ThinkingStepsChevron } from '@/ai-chat/thinking-steps/components/ThinkingStepsChevron';
import { THINKING_STEPS_HEADER_SWAP_DURATION_IN_SECONDS } from '@/ai-chat/thinking-steps/constants/ThinkingStepsHeaderSwapDurationInSeconds';
import { CHAT_MESSAGE_HEADER_HEIGHT } from '@/chat/constants/ChatMessageHeaderHeight';
import { EASE_OUT } from '@/ui/theme/constants/EaseOut';

const StyledHeaderTrigger = styled.div`
  border-radius: ${themeCssVariables.border.radius.sm};
  cursor: pointer;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  max-width: 100%;
  user-select: none;
  width: fit-content;

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 2px;
  }

  &[aria-disabled='true'],
  &[data-disabled] {
    cursor: default;
  }
`;

const StyledChevronSlot = styled(motion.span)`
  align-items: center;
  display: flex;
  height: ${CHAT_MESSAGE_HEADER_HEIGHT};
`;

type ThinkingStepsHeaderTriggerProps = {
  hasChevron: boolean;
  isExpanded: boolean;
  children: ReactNode;
};

export const ThinkingStepsHeaderTrigger = ({
  hasChevron,
  isExpanded,
  children,
}: ThinkingStepsHeaderTriggerProps) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <Collapsible.Trigger
      nativeButton={false}
      disabled={!hasChevron}
      render={
        <StyledHeaderTrigger
          data-hover-card-ignore
          data-thinking-steps-trigger
        />
      }
    >
      {children}
      {hasChevron && (
        <StyledChevronSlot
          layout="position"
          layoutDependency={isExpanded}
          transition={{
            duration: shouldReduceMotion
              ? 0
              : THINKING_STEPS_HEADER_SWAP_DURATION_IN_SECONDS,
            ease: EASE_OUT,
          }}
        >
          <ThinkingStepsChevron isExpanded={isExpanded} isShownOnHover />
        </StyledChevronSlot>
      )}
    </Collapsible.Trigger>
  );
};
