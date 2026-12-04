import { isDefined } from 'twenty-shared/utils';

import { NAVIGATION_MENU_BUILT_IN_SECTIONS } from '@/navigation-menu-item/common/constants/NavigationMenuBuiltInSections';
import { type NavigationMenuBuiltInSectionRequirements } from '@/navigation-menu-item/common/types/NavigationMenuBuiltInSectionRequirements';
import { permissionFlagMapSelector } from '@/settings/roles/states/permissionFlagMapSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useWorkspaceFeatureFlagsMap } from '@/workspace/hooks/useWorkspaceFeatureFlagsMap';

const findBuiltInSection = (
  builtInSectionKey: string | null | undefined,
): NavigationMenuBuiltInSectionRequirements | undefined =>
  NAVIGATION_MENU_BUILT_IN_SECTIONS.find(
    ({ key }) => key === builtInSectionKey,
  );

export const useNavigationMenuBuiltInSectionAvailability = () => {
  const permissionFlagMap = useAtomStateValue(permissionFlagMapSelector);
  const featureFlagsMap = useWorkspaceFeatureFlagsMap();

  const hasRequiredFeatureFlags = (
    builtInSection: NavigationMenuBuiltInSectionRequirements,
  ) =>
    (builtInSection.requiredFeatureFlags ?? []).every(
      (requiredFeatureFlag) => featureFlagsMap[requiredFeatureFlag],
    );

  const hasBuiltInSectionFeatureFlags = (
    builtInSectionKey: string | null | undefined,
  ) => {
    const builtInSection = findBuiltInSection(builtInSectionKey);

    return isDefined(builtInSection) && hasRequiredFeatureFlags(builtInSection);
  };

  const isBuiltInSectionAvailable = (
    builtInSectionKey: string | null | undefined,
  ) => {
    const builtInSection = findBuiltInSection(builtInSectionKey);

    if (!isDefined(builtInSection)) {
      return false;
    }

    const { requiredPermissionFlag } = builtInSection;
    const hasRequiredPermission =
      !isDefined(requiredPermissionFlag) ||
      Boolean(permissionFlagMap[requiredPermissionFlag]);

    return hasRequiredPermission && hasRequiredFeatureFlags(builtInSection);
  };

  return { isBuiltInSectionAvailable, hasBuiltInSectionFeatureFlags };
};
