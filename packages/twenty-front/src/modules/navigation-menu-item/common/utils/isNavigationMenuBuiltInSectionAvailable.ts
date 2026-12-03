import { isDefined } from 'twenty-shared/utils';

import { NAVIGATION_MENU_BUILT_IN_SECTIONS } from '@/navigation-menu-item/common/constants/NavigationMenuBuiltInSections';
import { type NavigationMenuBuiltInSectionRequirements } from '@/navigation-menu-item/common/types/NavigationMenuBuiltInSectionRequirements';
import { hasNavigationMenuBuiltInSectionFeatureFlags } from '@/navigation-menu-item/common/utils/hasNavigationMenuBuiltInSectionFeatureFlags';

export const isNavigationMenuBuiltInSectionAvailable = ({
  builtInSectionKey,
  featureFlagsMap,
  permissionFlagMap,
}: {
  builtInSectionKey: string | null | undefined;
  featureFlagsMap: Record<string, boolean>;
  permissionFlagMap: Partial<Record<string, boolean>>;
}) => {
  const builtInSection: NavigationMenuBuiltInSectionRequirements | undefined =
    NAVIGATION_MENU_BUILT_IN_SECTIONS.find(
      ({ key }) => key === builtInSectionKey,
    );

  if (!isDefined(builtInSection)) {
    return false;
  }

  const { requiredPermissionFlag } = builtInSection;
  const hasRequiredPermission =
    !isDefined(requiredPermissionFlag) ||
    permissionFlagMap[requiredPermissionFlag] === true;

  return (
    hasRequiredPermission &&
    hasNavigationMenuBuiltInSectionFeatureFlags({
      builtInSectionKey,
      featureFlagsMap,
    })
  );
};
