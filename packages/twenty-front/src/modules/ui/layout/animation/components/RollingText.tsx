import { styled } from '@linaria/react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { type ReactNode, useState } from 'react';
import { useTheme } from 'twenty-ui/theme';

import { EASE_OUT } from '@/ui/theme/constants/EaseOut';

const StyledContainer = styled.span`
  display: inline-flex;
  min-width: 0;
  position: relative;

  &[data-is-clipped] {
    overflow: hidden;
  }
`;

const StyledFace = styled(motion.span)`
  display: inline-flex;
  min-width: 0;
`;

type RollingTextProps = {
  rollKey: string;
  children: ReactNode;
  rollOffsetPercent?: number;
  isClipped?: boolean;
};

export const RollingText = ({
  rollKey,
  children,
  rollOffsetPercent = 100,
  isClipped = false,
}: RollingTextProps) => {
  const theme = useTheme();
  const shouldReduceMotion = useReducedMotion();
  const offsetPercent = shouldReduceMotion ? 0 : rollOffsetPercent;
  const [roll, setRoll] = useState({ rollKey, count: 0 });

  if (roll.rollKey !== rollKey) {
    setRoll({ rollKey, count: roll.count + 1 });
  }

  return (
    <StyledContainer data-is-clipped={isClipped || undefined}>
      <AnimatePresence initial={false} mode="popLayout">
        <StyledFace
          key={roll.count}
          initial={{ opacity: 0, y: `${offsetPercent}%` }}
          animate={{ opacity: 1, y: '0%' }}
          exit={{ opacity: 0, y: `${-offsetPercent}%` }}
          transition={{
            duration: shouldReduceMotion ? 0 : theme.animation.duration.normal,
            ease: EASE_OUT,
          }}
        >
          {children}
        </StyledFace>
      </AnimatePresence>
    </StyledContainer>
  );
};
