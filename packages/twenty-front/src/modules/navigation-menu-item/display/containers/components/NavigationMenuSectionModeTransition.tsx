import { styled } from '@linaria/react';
import { type ReactNode, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { NavigationMenuSectionModeTransitionEffect } from '@/navigation-menu-item/display/effect-components/NavigationMenuSectionModeTransitionEffect';

const StyledContainer = styled.div`
  display: contents;
`;

type NavigationMenuSectionModeTransitionProps = {
  sectionId: string;
  isEditable: boolean;
  children: ReactNode;
};

export const NavigationMenuSectionModeTransition = ({
  sectionId,
  isEditable,
  children,
}: NavigationMenuSectionModeTransitionProps) => {
  const [containerElement, setContainerElement] =
    useState<HTMLDivElement | null>(null);

  return (
    <StyledContainer ref={setContainerElement}>
      {isDefined(containerElement) && (
        <NavigationMenuSectionModeTransitionEffect
          containerElement={containerElement}
          sectionId={sectionId}
          isEditable={isEditable}
        />
      )}
      {children}
    </StyledContainer>
  );
};
