import { styled } from '@linaria/react';
import { type ReactNode, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { NavigationMenuSectionIdContext } from '@/navigation-menu-item/common/contexts/NavigationMenuSectionIdContext';
import { NavigationMenuSectionModeTransitionEffect } from '@/navigation-menu-item/display/effect-components/NavigationMenuSectionModeTransitionEffect';

const StyledContainer = styled.div`
  display: contents;
`;

type NavigationMenuSectionModeTransitionProps = {
  sectionId: string;
  children: ReactNode;
};

export const NavigationMenuSectionModeTransition = ({
  sectionId,
  children,
}: NavigationMenuSectionModeTransitionProps) => {
  const [containerElement, setContainerElement] =
    useState<HTMLDivElement | null>(null);

  return (
    <NavigationMenuSectionIdContext.Provider value={sectionId}>
      <StyledContainer ref={setContainerElement}>
        {children}
        {isDefined(containerElement) && (
          <NavigationMenuSectionModeTransitionEffect
            containerElement={containerElement}
            sectionId={sectionId}
          />
        )}
      </StyledContainer>
    </NavigationMenuSectionIdContext.Provider>
  );
};
