import { useLingui } from '@lingui/react/macro';
import { Dropdown } from 'twenty-ui/components/navigation';
import { NavigationMenuItemType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { IconTrash } from 'twenty-ui/icon';

import { currentNavigationMenuTabIdState } from '@/navigation-menu-item/common/states/currentNavigationMenuTabIdState';
import { useGetNavigationMenuTabDisplay } from '@/navigation-menu-item/display/hooks/useGetNavigationMenuTabDisplay';
import { NavigationMenuItemContainerNameEditor } from '@/navigation-menu-item/edit/components/NavigationMenuItemContainerNameEditor';
import { NavigationMenuItemSelectableItem } from '@/navigation-menu-item/edit/components/NavigationMenuItemSelectableItem';
import { NavigationMenuItemVisibilityEditor } from '@/navigation-menu-item/edit/components/NavigationMenuItemVisibilityEditor';
import { useNavigationMenuContainerReorderOptions } from '@/navigation-menu-item/edit/hooks/useNavigationMenuContainerReorderOptions';
import { useNavigationMenuItemMoveRemove } from '@/navigation-menu-item/edit/hooks/useNavigationMenuItemMoveRemove';
import { useNavigationMenuItemVisibilityOption } from '@/navigation-menu-item/edit/hooks/useNavigationMenuItemVisibilityOption';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

type NavigationMenuTabMenuContentProps = {
  tab: Pick<
    NavigationMenuItem,
    'id' | 'name' | 'icon' | 'conditionalAvailability'
  >;
};

export const NavigationMenuTabMenuContent = ({
  tab,
}: NavigationMenuTabMenuContentProps) => {
  const { t } = useLingui();
  const { closeDropdown } = useCloseDropdown();
  const setCurrentNavigationMenuTabId = useSetAtomState(
    currentNavigationMenuTabIdState,
  );
  const { remove } = useNavigationMenuItemMoveRemove('workspace');
  const reorderOptions = useNavigationMenuContainerReorderOptions({
    itemId: tab.id,
    type: NavigationMenuItemType.TAB,
    containerId: null,
    onMoved: () => closeDropdown(),
  });
  const visibilityOption = useNavigationMenuItemVisibilityOption(tab);

  const getNavigationMenuTabDisplay = useGetNavigationMenuTabDisplay();
  const tabDisplay = getNavigationMenuTabDisplay(tab);

  return (
    <>
      <Dropdown.Page id="root">
        <NavigationMenuItemContainerNameEditor
          item={{
            ...tab,
            name: tabDisplay.name ?? null,
            icon: tabDisplay.iconKey,
          }}
          placeholder={t`Tab name`}
          hasIconPicker
          onSubmit={() => closeDropdown()}
        />
        <Dropdown.Separator />
        {isDefined(visibilityOption) && (
          <>
            <Dropdown.Section>
              <NavigationMenuItemSelectableItem item={visibilityOption} />
            </Dropdown.Section>
            <Dropdown.Separator />
          </>
        )}
        <Dropdown.Section>
          {reorderOptions.map((option) => (
            <NavigationMenuItemSelectableItem key={option.id} item={option} />
          ))}
          <NavigationMenuItemSelectableItem
            item={{
              id: 'delete',
              label: t`Delete tab`,
              Icon: IconTrash,
              accent: 'danger',
              onClick: () => {
                setCurrentNavigationMenuTabId(null);
                void remove(tab.id);
                closeDropdown();
              },
            }}
          />
        </Dropdown.Section>
      </Dropdown.Page>
      {isDefined(visibilityOption) && (
        <Dropdown.Page id="visibility">
          <Dropdown.Back>{visibilityOption.label}</Dropdown.Back>
          <NavigationMenuItemVisibilityEditor item={tab} />
        </Dropdown.Page>
      )}
    </>
  );
};
