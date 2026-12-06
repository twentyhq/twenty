import { NavigationMenuItemVisibilityEditor } from '@/navigation-menu-item/edit/components/NavigationMenuItemVisibilityEditor';
import { useNavigationMenuItemEditController } from '@/navigation-menu-item/edit/hooks/useNavigationMenuItemEditController';
import { navigationMenuItemVisibilityRequestComponentState } from '@/side-panel/pages/navigation-menu-item-visibility/states/navigationMenuItemVisibilityRequestComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { isDefined } from 'twenty-shared/utils';

export const SidePanelNavigationMenuItemVisibilityPage = () => {
  const navigationMenuItemVisibilityRequest = useAtomComponentStateValue(
    navigationMenuItemVisibilityRequestComponentState,
  );
  const { currentItems, isDraftMode } =
    useNavigationMenuItemEditController('workspace');

  const item = currentItems.find(
    ({ id }) =>
      id === navigationMenuItemVisibilityRequest?.navigationMenuItemId,
  );

  if (!isDraftMode || !isDefined(item)) {
    return null;
  }

  return <NavigationMenuItemVisibilityEditor key={item.id} item={item} />;
};
