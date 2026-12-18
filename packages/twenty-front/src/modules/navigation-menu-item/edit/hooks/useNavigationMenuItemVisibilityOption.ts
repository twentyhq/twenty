import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { IconEye, IconEyeX, IconLayoutSidebarRight } from 'twenty-ui/icon';

import { useConditionalAvailabilityRuleSummary } from '@/conditional-availability/filter-builder/hooks/useConditionalAvailabilityRuleSummary';
import { type NavigationMenuItemOption } from '@/navigation-menu-item/edit/types/NavigationMenuItemOption';
import { useNavigationMenuItemVisibilitySidePanel } from '@/side-panel/hooks/useNavigationMenuItemVisibilitySidePanel';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

export const useNavigationMenuItemVisibilityOption = (
  item: Pick<NavigationMenuItem, 'id' | 'conditionalAvailability'> | undefined,
): NavigationMenuItemOption | null => {
  const { t } = useLingui();
  const { openNavigationMenuItemVisibilityInSidePanel } =
    useNavigationMenuItemVisibilitySidePanel();
  const conditionalAvailabilityRuleSummary =
    useConditionalAvailabilityRuleSummary({
      conditionalAvailability: item?.conditionalAvailability,
      objectMetadataId: null,
    });

  if (!isDefined(item)) {
    return null;
  }

  const hasVisibilityRule = isDefined(item.conditionalAvailability);

  return {
    id: 'visibility',
    label: t`Visibility`,
    Icon: hasVisibilityRule ? IconEyeX : IconEye,
    EndIcon: IconLayoutSidebarRight,
    contextualText: conditionalAvailabilityRuleSummary ?? t`Everyone`,
    onClick: () => openNavigationMenuItemVisibilityInSidePanel(item.id),
  };
};
