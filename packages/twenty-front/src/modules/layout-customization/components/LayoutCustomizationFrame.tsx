import { styled } from '@linaria/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';

import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { RootStackingContextZIndices } from '@/ui/layout/constants/RootStackingContextZIndices';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const StyledFrame = styled(motion.div)`
  border: ${themeCssVariables.spacing['0.5']} solid
    ${themeCssVariables.color.blue};
  border-radius: ${themeCssVariables.border.radius.md};
  box-sizing: border-box;
  inset: ${themeCssVariables.spacing[1]};
  pointer-events: none;
  position: absolute;
  z-index: ${RootStackingContextZIndices.LayoutCustomizationBar};
`;

export const LayoutCustomizationFrame = () => {
  const theme = useTheme();
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );

  return (
    <AnimatePresence>
      {isLayoutCustomizationModeEnabled && (
        <StyledFrame
          aria-hidden
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{
            duration: theme.animation.duration.normal,
            ease: 'easeInOut',
          }}
        />
      )}
    </AnimatePresence>
  );
};
