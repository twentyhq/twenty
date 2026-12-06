import { type NavigationMenuItemVisibilityContext } from '@/navigation-menu-item/common/types/NavigationMenuItemVisibilityContext';
import { evaluateConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import {
  FeatureFlagKey,
  type NavigationMenuItem,
} from '~/generated-metadata/graphql';

export const filterNavigationMenuItemsByVisibilityRule = <
  TNavigationMenuItem extends Pick<
    NavigationMenuItem,
    'conditionalAvailability'
  >,
>({
  navigationMenuItems,
  context,
}: {
  navigationMenuItems: TNavigationMenuItem[];
  context: NavigationMenuItemVisibilityContext;
}): TNavigationMenuItem[] => {
  const isVisibilityRuleEnabled =
    context.featureFlags[
      FeatureFlagKey.IS_WIDGET_CONDITIONAL_AVAILABILITY_ENABLED
    ] ?? false;

  if (!isVisibilityRuleEnabled) {
    return navigationMenuItems;
  }

  return navigationMenuItems.filter((navigationMenuItem) =>
    evaluateConditionalEvaluationNode({
      node: navigationMenuItem.conditionalAvailability,
      context,
    }),
  );
};
