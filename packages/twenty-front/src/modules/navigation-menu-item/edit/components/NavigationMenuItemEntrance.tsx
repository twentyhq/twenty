import { styled } from '@linaria/react';
import { motion, useReducedMotion } from 'framer-motion';
import { type ReactNode, useContext } from 'react';
import { useTheme } from 'twenty-ui/theme';

import { NavigationMenuItemEntranceDisabledContext } from '@/navigation-menu-item/common/contexts/NavigationMenuItemEntranceDisabledContext';

const StyledContainer = styled.div`
  overflow: hidden;
`;

const AnimatedContainer = motion.create(StyledContainer);

type NavigationMenuItemEntranceProps = {
  children: ReactNode;
};

export const NavigationMenuItemEntrance = ({
  children,
}: NavigationMenuItemEntranceProps) => {
  const theme = useTheme();
  const shouldReduceMotion = useReducedMotion();
  const isEntranceDisabled = useContext(
    NavigationMenuItemEntranceDisabledContext,
  );
  const shouldSkipEntrance = shouldReduceMotion === true || isEntranceDisabled;

  return (
    <AnimatedContainer
      initial={shouldSkipEntrance ? false : { height: 0, opacity: 0 }}
      animate={{ height: 'auto', opacity: 1 }}
      transition={{
        duration: shouldSkipEntrance ? 0 : theme.animation.duration.normal,
        ease: 'easeInOut',
      }}
    >
      {children}
    </AnimatedContainer>
  );
};
