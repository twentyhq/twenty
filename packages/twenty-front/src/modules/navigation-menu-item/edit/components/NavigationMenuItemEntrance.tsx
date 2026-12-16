import { type ReactNode, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { NavigationMenuItemEntranceEffect } from '@/navigation-menu-item/edit/effect-components/NavigationMenuItemEntranceEffect';

type NavigationMenuItemEntranceProps = {
  children: ReactNode;
};

export const NavigationMenuItemEntrance = ({
  children,
}: NavigationMenuItemEntranceProps) => {
  const [containerElement, setContainerElement] =
    useState<HTMLDivElement | null>(null);

  return (
    <div ref={setContainerElement}>
      {children}
      {isDefined(containerElement) && (
        <NavigationMenuItemEntranceEffect containerElement={containerElement} />
      )}
    </div>
  );
};
