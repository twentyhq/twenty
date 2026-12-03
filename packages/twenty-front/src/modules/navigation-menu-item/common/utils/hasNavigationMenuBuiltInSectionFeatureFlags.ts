import { isDefined } from 'twenty-shared/utils';

import { NAVIGATION_MENU_BUILT_IN_SECTIONS } from '@/navigation-menu-item/common/constants/NavigationMenuBuiltInSections';
import { type NavigationMenuBuiltInSectionRequirements } from '@/navigation-menu-item/common/types/NavigationMenuBuiltInSectionRequirements';

export const hasNavigationMenuBuiltInSectionFeatureFlags = ({
  builtInSectionKey,
  featureFlagsMap,
}: {
  builtInSectionKey: string | null | undefined;
  featureFlagsMap: Record<string, boolean>;
}) => {
  const builtInSection: NavigationMenuBuiltInSectionRequirements | undefined =
    NAVIGATION_MENU_BUILT_IN_SECTIONS.find(
      ({ key }) => key === builtInSectionKey,
    );

  if (!isDefined(builtInSection)) {
    return false;
  }

  return (builtInSection.requiredFeatureFlags ?? []).every(
    (requiredFeatureFlag) => featureFlagsMap[requiredFeatureFlag],
  );
};
