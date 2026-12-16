import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { IconEye, IconEyeX } from 'twenty-ui/icon';

import { type NavigationMenuItemOption } from '@/navigation-menu-item/edit/types/NavigationMenuItemOption';
import { useNavigationMenuItemVisibilitySidePanel } from '@/side-panel/hooks/useNavigationMenuItemVisibilitySidePanel';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

export const useNavigationMenuItemVisibilityOption = (
  item: Pick<NavigationMenuItem, 'id' | 'conditionalAvailability'> | undefined,
): NavigationMenuItemOption | null => {
  const { t } = useLingui();
  const { openNavigationMenuItemVisibilityInSidePanel } =
    useNavigationMenuItemVisibilitySidePanel();

  if (!isDefined(item)) {
    return null;
  }

  const hasVisibilityRule = isDefined(item.conditionalAvailability);

  return {
    id: 'visibility',
    label: t`Visibility`,
    Icon: hasVisibilityRule ? IconEyeX : IconEye,
    contextualText: hasVisibilityRule ? t`Custom rule` : t`Everyone`,
    contextualTextPlacement: 'end',
    onClick: () => openNavigationMenuItemVisibilityInSidePanel(item.id),
  };
};
