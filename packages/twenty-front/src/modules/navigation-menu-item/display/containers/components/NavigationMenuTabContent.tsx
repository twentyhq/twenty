import { useLingui } from '@lingui/react/macro';
import { IconPaint } from 'twenty-ui/icon';

import { NavigationMenuTabIdContext } from '@/navigation-menu-item/common/contexts/NavigationMenuTabIdContext';
import { NavigationMenuTabFirstItemRequestResetEffect } from '@/navigation-menu-item/display/effect-components/NavigationMenuTabFirstItemRequestResetEffect';
import { useEnterLayoutCustomizationMode } from '@/layout-customization/hooks/useEnterLayoutCustomizationMode';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { NavigationMenuContainerContent } from '@/navigation-menu-item/display/containers/components/NavigationMenuContainerContent';
import { useIsNavigationMenuContainerEmpty } from '@/navigation-menu-item/display/hooks/useIsNavigationMenuContainerEmpty';
import { useCanCustomizeSidebar } from '@/navigation/hooks/useCanCustomizeSidebar';
import { NavigationDrawerItem } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerItem';
import { NavigationDrawerSection } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerSection';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type NavigationMenuTabContentProps = {
  containerId: string | null;
};

export const NavigationMenuTabContent = ({
  containerId,
}: NavigationMenuTabContentProps) => {
  const { t } = useLingui();
  const canCustomizeSidebar = useCanCustomizeSidebar();
  const { enterLayoutCustomizationMode } = useEnterLayoutCustomizationMode();
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );
  const isEmptyTab = useIsNavigationMenuContainerEmpty(containerId);

  return (
    <NavigationMenuTabIdContext.Provider value={containerId}>
      <NavigationMenuContainerContent containerId={containerId} />
      {!isLayoutCustomizationModeEnabled &&
        isEmptyTab &&
        canCustomizeSidebar && (
          <NavigationDrawerSection>
            <NavigationDrawerItem
              Icon={IconPaint}
              label={t`Customize tab`}
              onClick={() => enterLayoutCustomizationMode()}
              triggerEvent="CLICK"
              variant="tertiary"
            />
          </NavigationDrawerSection>
        )}
      <NavigationMenuTabFirstItemRequestResetEffect
        navigationMenuTabId={containerId}
      />
    </NavigationMenuTabIdContext.Provider>
  );
};
