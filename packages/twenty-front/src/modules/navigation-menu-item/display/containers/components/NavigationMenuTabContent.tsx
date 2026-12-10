import { NavigationMenuTabIdContext } from '@/navigation-menu-item/common/contexts/NavigationMenuTabIdContext';
import { NavigationMenuTabFirstItemRequestResetEffect } from '@/navigation-menu-item/display/effect-components/NavigationMenuTabFirstItemRequestResetEffect';
import { NavigationMenuContainerContent } from '@/navigation-menu-item/display/containers/components/NavigationMenuContainerContent';

type NavigationMenuTabContentProps = {
  containerId: string | null;
};

export const NavigationMenuTabContent = ({
  containerId,
}: NavigationMenuTabContentProps) => (
  <NavigationMenuTabIdContext.Provider value={containerId}>
    <NavigationMenuContainerContent containerId={containerId} />
    <NavigationMenuTabFirstItemRequestResetEffect
      navigationMenuTabId={containerId}
    />
  </NavigationMenuTabIdContext.Provider>
);
