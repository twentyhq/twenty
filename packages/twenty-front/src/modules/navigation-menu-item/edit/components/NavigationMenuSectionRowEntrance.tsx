import { type ReactNode, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { NavigationMenuItemEntranceDisabledContext } from '@/navigation-menu-item/common/contexts/NavigationMenuItemEntranceDisabledContext';
import { NavigationMenuSectionRowEntranceEffect } from '@/navigation-menu-item/edit/effect-components/NavigationMenuSectionRowEntranceEffect';

type NavigationMenuSectionRowEntranceProps = {
  sectionId: string;
  children: ReactNode;
};

export const NavigationMenuSectionRowEntrance = ({
  sectionId,
  children,
}: NavigationMenuSectionRowEntranceProps) => {
  const [containerElement, setContainerElement] =
    useState<HTMLDivElement | null>(null);

  return (
    <NavigationMenuItemEntranceDisabledContext.Provider value>
      <div ref={setContainerElement}>
        {children}
        {isDefined(containerElement) && (
          <NavigationMenuSectionRowEntranceEffect
            containerElement={containerElement}
            sectionId={sectionId}
          />
        )}
      </div>
    </NavigationMenuItemEntranceDisabledContext.Provider>
  );
};
