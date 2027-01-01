import { styled } from '@linaria/react';
import { lazy, type ReactNode, Suspense } from 'react';

import { isNavigationCustomizationEnabledSelector } from '@/layout-customization/states/isNavigationCustomizationEnabledSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const LazyNavigationMenuTabMoreButtonDropTarget = lazy(() =>
  import('@/navigation-menu-item/display/dnd/components/NavigationMenuTabMoreButtonDropTarget').then(
    (module) => ({ default: module.NavigationMenuTabMoreButtonDropTarget }),
  ),
);

const StyledMoreButtonContainer = styled.span`
  display: flex;
  position: relative;
`;

type MainNavigationDrawerMoreTabsDropTargetProps = {
  children: ReactNode;
};

export const MainNavigationDrawerMoreTabsDropTarget = ({
  children,
}: MainNavigationDrawerMoreTabsDropTargetProps) => {
  const isNavigationCustomizationEnabled = useAtomStateValue(
    isNavigationCustomizationEnabledSelector,
  );

  return (
    <StyledMoreButtonContainer>
      {children}
      {isNavigationCustomizationEnabled && (
        <Suspense fallback={null}>
          <LazyNavigationMenuTabMoreButtonDropTarget />
        </Suspense>
      )}
    </StyledMoreButtonContainer>
  );
};
