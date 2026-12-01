import { styled } from '@linaria/react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { ShimmeringText } from '@/ai-chat/components/ShimmeringText';
import { EASE_OUT } from '@/ui/theme/constants/EaseOut';

const StyledLabelWindow = styled.div`
  display: flex;
  min-width: 0;
  overflow: hidden;
  position: relative;
`;

const StyledLabelFaceBase = styled.div`
  display: flex;
  min-width: 0;
`;

const StyledLabelFace = motion.create(StyledLabelFaceBase);

const StyledShimmeringLabel = styled(ShimmeringText)`
  font-size: ${themeCssVariables.font.size.md};
  line-height: inherit;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledLabel = styled.span`
  font-size: ${themeCssVariables.font.size.md};
  line-height: inherit;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

type ThinkingStepsSummaryIndicatorProps = {
  labelKey: string;
  label: string;
  isShimmering?: boolean;
};

export const ThinkingStepsSummaryIndicator = ({
  labelKey,
  label,
  isShimmering = true,
}: ThinkingStepsSummaryIndicatorProps) => {
  const theme = useTheme();
  const shouldReduceMotion = useReducedMotion();

  return (
    <StyledLabelWindow>
      <AnimatePresence initial={false} mode="popLayout">
        <StyledLabelFace
          key={labelKey}
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '-100%', opacity: 0 }}
          transition={{
            duration: shouldReduceMotion ? 0 : theme.animation.duration.normal,
            ease: EASE_OUT,
          }}
        >
          {isShimmering ? (
            <StyledShimmeringLabel>{label}</StyledShimmeringLabel>
          ) : (
            <StyledLabel>{label}</StyledLabel>
          )}
        </StyledLabelFace>
      </AnimatePresence>
    </StyledLabelWindow>
  );
};
