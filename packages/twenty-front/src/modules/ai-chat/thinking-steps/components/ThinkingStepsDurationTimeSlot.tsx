import { styled } from '@linaria/react';
import { AnimatePresence, motion } from 'framer-motion';
import { type ReactNode } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { Text } from 'twenty-ui/primitives/typography';

import { THINKING_STEPS_HEADER_SWAP_DURATION_IN_SECONDS } from '@/ai-chat/thinking-steps/constants/ThinkingStepsHeaderSwapDurationInSeconds';
import { CHAT_MESSAGE_HEADER_HEIGHT } from '@/chat/constants/ChatMessageHeaderHeight';
import { EASE_OUT } from '@/ui/theme/constants/EaseOut';

const StyledTimeSlot = styled.span`
  align-items: center;
  display: inline-grid;
  flex-shrink: 0;
  height: ${CHAT_MESSAGE_HEADER_HEIGHT};
  justify-items: start;
  line-height: ${CHAT_MESSAGE_HEADER_HEIGHT};
  position: relative;
  text-align: start;
  white-space: nowrap;
`;

const StyledTimeLabel = styled(motion.span)`
  grid-area: 1 / 1;
`;

type ThinkingStepsDurationTimeSlotProps = {
  isExpanded: boolean;
  durationLabel: string;
  shouldReduceMotion: boolean | null;
  children: ReactNode;
};

export const ThinkingStepsDurationTimeSlot = ({
  isExpanded,
  durationLabel,
  shouldReduceMotion,
  children,
}: ThinkingStepsDurationTimeSlotProps) => (
  <StyledTimeSlot>
    <AnimatePresence initial={false} mode="popLayout">
      <StyledTimeLabel
        key={isExpanded ? 'duration' : 'timestamp'}
        initial={{
          opacity: 0,
          clipPath: doNotTranslate('inset(0 100% 0 0)'),
        }}
        animate={{ opacity: 1, clipPath: doNotTranslate('inset(0 0% 0 0)') }}
        exit={{ opacity: 0 }}
        transition={{
          type: 'tween',
          duration: shouldReduceMotion
            ? 0
            : THINKING_STEPS_HEADER_SWAP_DURATION_IN_SECONDS,
          ease: EASE_OUT,
        }}
      >
        {isExpanded ? (
          <Text render={<span />} size="sm" color="tertiary">
            {durationLabel}
          </Text>
        ) : (
          children
        )}
      </StyledTimeLabel>
    </AnimatePresence>
  </StyledTimeSlot>
);
