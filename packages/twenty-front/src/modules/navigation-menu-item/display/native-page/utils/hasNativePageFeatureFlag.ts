import { isDefined } from 'twenty-shared/utils';

import { getNativePageNavigationMenuItemConfig } from '@/navigation-menu-item/display/native-page/utils/getNativePageNavigationMenuItemConfig';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

export const hasNativePageFeatureFlag = ({
  item,
  featureFlagsMap,
}: {
  item: Pick<NavigationMenuItem, 'nativePageKey'>;
  featureFlagsMap: Record<string, boolean>;
}): boolean => {
  const requiredFeatureFlag =
    getNativePageNavigationMenuItemConfig(item)?.requiredFeatureFlag;

  return (
    !isDefined(requiredFeatureFlag) ||
    (featureFlagsMap[requiredFeatureFlag] ?? false)
  );
};
