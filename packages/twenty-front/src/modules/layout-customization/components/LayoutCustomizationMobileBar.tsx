import { styled } from '@linaria/react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';

import { LayoutCustomizationBarActions } from '@/layout-customization/components/LayoutCustomizationBarActions';
import { LayoutCustomizationBarTitle } from '@/layout-customization/components/LayoutCustomizationBarTitle';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const StyledAnimatedContainer = styled(motion.div)`
  flex-shrink: 0;
  overflow: hidden;
`;

const StyledBar = styled.div`
  align-items: center;
  background: ${themeCssVariables.accent.accent9};
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.onAccent};
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  height: ${themeCssVariables.spacing[10]};
  justify-content: space-between;
  padding: 0 ${themeCssVariables.spacing[3]};
`;

export const LayoutCustomizationMobileBar = () => {
  const theme = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );

  return (
    <AnimatePresence>
      {isLayoutCustomizationModeEnabled && (
        <StyledAnimatedContainer
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{
            duration: prefersReducedMotion
              ? 0
              : theme.animation.duration.normal,
            ease: 'easeInOut',
          }}
        >
          <StyledBar data-globally-prevent-click-outside="true">
            <LayoutCustomizationBarTitle />
            <LayoutCustomizationBarActions />
          </StyledBar>
        </StyledAnimatedContainer>
      )}
    </AnimatePresence>
  );
};
