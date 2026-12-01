import { styled } from '@linaria/react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { ShimmeringText } from '@/ai-chat/components/ShimmeringText';
import { EASE_OUT } from '@/ui/theme/constants/EaseOut';

const StyledSlotBase = styled.div`
  background: ${themeCssVariables.background.primary};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.tertiary};
  flex-shrink: 0;
  height: 16px;
  overflow: hidden;
  position: relative;
  transform-origin: left center;
  width: 16px;
`;

const StyledSlot = motion.create(StyledSlotBase);

const StyledSlotFaceBase = styled.div`
  align-items: center;
  display: flex;
  inset: 0;
  justify-content: center;
  position: absolute;
`;

const StyledSlotFace = motion.create(StyledSlotFaceBase);

const StyledLabelWindow = styled.div`
  display: flex;
  min-width: 0;
  overflow: hidden;
  position: relative;
`;

const StyledLabelFaceBase = styled.div`
  align-items: center;
  display: flex;
  min-width: 0;
  overflow: hidden;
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
  color: inherit;
  font-size: ${themeCssVariables.font.size.md};
  line-height: inherit;
  white-space: nowrap;
`;

type LabelMotion = 'roll' | 'collapse';

const LABEL_VARIANTS = {
  enter: (labelMotion: LabelMotion) =>
    labelMotion === 'collapse'
      ? { width: 0, opacity: 0, y: 0 }
      : { y: '100%', opacity: 0 },
  rest: { width: 'auto', y: 0, opacity: 1 },
  leave: (labelMotion: LabelMotion) =>
    labelMotion === 'collapse'
      ? { width: 0, opacity: 0, y: 0 }
      : { y: '-100%', opacity: 0 },
};

type ThinkingStepsSummaryIndicatorProps = {
  iconKey?: string;
  icon?: ReactNode;
  labelKey: string;
  label: string;
  isWorking: boolean;
};

export const ThinkingStepsSummaryIndicator = ({
  iconKey,
  icon,
  labelKey,
  label,
  isWorking,
}: ThinkingStepsSummaryIndicatorProps) => {
  const theme = useTheme();
  const shouldReduceMotion = useReducedMotion();

  const transition = {
    duration: shouldReduceMotion ? 0 : theme.animation.duration.normal,
    ease: EASE_OUT,
  };
  const labelMotion: LabelMotion = isWorking ? 'roll' : 'collapse';
  const slotGap = theme.spacingMultiplicator * 2;
  const slotShown = { width: 16, marginRight: 0, opacity: 1, scale: 1 };
  const slotHidden = {
    width: 0,
    marginRight: -slotGap,
    opacity: 0,
    scale: 0.6,
  };

  return (
    <>
      <AnimatePresence initial={false}>
        {isDefined(icon) && (
          <StyledSlot
            key="slot"
            aria-hidden="true"
            initial={slotHidden}
            animate={slotShown}
            exit={slotHidden}
            transition={transition}
          >
            <AnimatePresence initial={false}>
              <StyledSlotFace
                key={iconKey}
                initial={{ y: '100%', opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: '-100%', opacity: 0 }}
                transition={transition}
              >
                {icon}
              </StyledSlotFace>
            </AnimatePresence>
          </StyledSlot>
        )}
      </AnimatePresence>
      <StyledLabelWindow>
        <AnimatePresence initial={false} custom={labelMotion} mode="popLayout">
          <StyledLabelFace
            key={labelKey}
            custom={labelMotion}
            variants={LABEL_VARIANTS}
            initial="enter"
            animate="rest"
            exit="leave"
            transition={transition}
          >
            {isWorking ? (
              <StyledShimmeringLabel>{label}</StyledShimmeringLabel>
            ) : (
              <StyledLabel>{label}</StyledLabel>
            )}
          </StyledLabelFace>
        </AnimatePresence>
      </StyledLabelWindow>
    </>
  );
};
