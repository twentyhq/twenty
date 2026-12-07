import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { NavigationMenuItemType } from 'twenty-shared/types';
import { Dropdown, useDropdownPage } from 'twenty-ui/components/navigation';
import {
  IconEye,
  IconFolderSymlink,
  IconPlus,
  IconTrash,
} from 'twenty-ui/icon';
import { isDefined } from 'twenty-shared/utils';

import { useHomeNavigationMenuTab } from '@/navigation-menu-item/display/hooks/useHomeNavigationMenuTab';
import { useGetNavigationMenuTabDisplay } from '@/navigation-menu-item/display/hooks/useGetNavigationMenuTabDisplay';
import { canMoveBuiltInSectionToContainer } from '@/navigation-menu-item/common/utils/canMoveBuiltInSectionToContainer';
import { isNavigationMenuItemBuiltInSection } from '@/navigation-menu-item/common/utils/isNavigationMenuItemBuiltInSection';
import { useGetNavigationMenuTabLabel } from '@/navigation-menu-item/display/hooks/useGetNavigationMenuTabLabel';
import { useNavigationMenuItemsData } from '@/navigation-menu-item/display/hooks/useNavigationMenuItemsData';
import { useWorkspaceNavigationMenuContainers } from '@/navigation-menu-item/display/hooks/useWorkspaceNavigationMenuContainers';
import { NavigationMenuItemContainerNameEditor } from '@/navigation-menu-item/edit/components/NavigationMenuItemContainerNameEditor';
import { NavigationMenuItemSelectableItem } from '@/navigation-menu-item/edit/components/NavigationMenuItemSelectableItem';
import { NavigationMenuItemVisibilityEditor } from '@/navigation-menu-item/edit/components/NavigationMenuItemVisibilityEditor';
import { NavigationMenuSectionVisibleItemLimitEditor } from '@/navigation-menu-item/edit/components/NavigationMenuSectionVisibleItemLimitEditor';
import { useNavigationMenuContainerReorderOptions } from '@/navigation-menu-item/edit/hooks/useNavigationMenuContainerReorderOptions';
import { useNavigationMenuItemMoveRemove } from '@/navigation-menu-item/edit/hooks/useNavigationMenuItemMoveRemove';
import { useNavigationMenuItemVisibilityOption } from '@/navigation-menu-item/edit/hooks/useNavigationMenuItemVisibilityOption';
import { type NavigationMenuItemOption } from '@/navigation-menu-item/edit/types/NavigationMenuItemOption';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

type NavigationMenuSectionMenuContentProps = {
  section: Pick<
    NavigationMenuItem,
    | 'id'
    | 'name'
    | 'icon'
    | 'parentId'
    | 'type'
    | 'builtInSectionKey'
    | 'visibleItemLimit'
    | 'conditionalAvailability'
  >;
  onAddItem?: () => void;
  onClose: () => void;
};

export const NavigationMenuSectionMenuContent = ({
  section,
  onAddItem,
  onClose,
}: NavigationMenuSectionMenuContentProps) => {
  const { t } = useLingui();
  const getNavigationMenuTabLabel = useGetNavigationMenuTabLabel();
  const { homeNavigationMenuTabLabel, HomeNavigationMenuTabIcon } =
    useHomeNavigationMenuTab();
  const getNavigationMenuTabDisplay = useGetNavigationMenuTabDisplay();
  const { goToPage } = useDropdownPage();
  const { workspaceNavigationMenuItems } = useNavigationMenuItemsData();
  const { remove, moveToFolder } = useNavigationMenuItemMoveRemove('workspace');
  const tabs = useWorkspaceNavigationMenuContainers({
    type: NavigationMenuItemType.TAB,
    containerId: null,
  });
  const currentContainerId = section.parentId ?? null;
  const reorderOptions = useNavigationMenuContainerReorderOptions({
    itemId: section.id,
    type: NavigationMenuItemType.SECTION,
    containerId: currentContainerId,
    onMoved: onClose,
  });

  const visibilityOption = useNavigationMenuItemVisibilityOption(section);
  const removeOption: NavigationMenuItemOption = {
    id: 'remove',
    label: t`Remove section`,
    Icon: IconTrash,
    accent: 'danger',
    onClick: () => {
      void remove(section.id);
      onClose();
    },
  };

  const isBuiltInSection = isNavigationMenuItemBuiltInSection(section);
  const isVisibleItemLimitEditable = section.builtInSectionKey !== 'favorites';
  const visibleItemLimit = section.visibleItemLimit ?? null;

  const getVisibleItemLimitLabel = (limit: number | null) =>
    isDefined(limit)
      ? plural(limit, { one: '# item', other: '# items' })
      : t`All items`;

  const canMoveTo = (containerId: string | null) =>
    containerId !== currentContainerId &&
    (!isDefined(section.builtInSectionKey) ||
      canMoveBuiltInSectionToContainer({
        builtInSectionKey: section.builtInSectionKey,
        containerId,
        items: workspaceNavigationMenuItems,
      }));

  const moveTo = (containerId: string | null) => {
    void moveToFolder(section.id, containerId);
    onClose();
  };

  const tabOptions: NavigationMenuItemOption[] = [
    {
      id: 'home',
      label: homeNavigationMenuTabLabel,
      Icon: HomeNavigationMenuTabIcon,
      isDisabled: !canMoveTo(null),
      onClick: () => moveTo(null),
    },
    ...tabs.map((tab) => ({
      id: tab.id,
      label: getNavigationMenuTabLabel(tab),
      Icon: getNavigationMenuTabDisplay(tab).Icon,
      isDisabled: !canMoveTo(tab.id),
      onClick: () => moveTo(tab.id),
    })),
  ];

  return (
    <>
      <Dropdown.Page id="root">
        {!isBuiltInSection && (
          <>
            <NavigationMenuItemContainerNameEditor
              item={section}
              placeholder={t`Section name`}
              onSubmit={onClose}
            />
            <Dropdown.Separator />
          </>
        )}
        {(isDefined(onAddItem) || isVisibleItemLimitEditable) && (
          <>
            <Dropdown.Section>
              {isDefined(onAddItem) && (
                <NavigationMenuItemSelectableItem
                  item={{
                    id: 'add-item',
                    label: t`Add item`,
                    Icon: IconPlus,
                    hasSubMenu: true,
                    onClick: onAddItem,
                  }}
                />
              )}
              {isVisibleItemLimitEditable && (
                <NavigationMenuItemSelectableItem
                  item={{
                    id: 'visible-item-limit',
                    label: t`Show`,
                    Icon: IconEye,
                    contextualText: getVisibleItemLimitLabel(visibleItemLimit),
                    hasSubMenu: true,
                    onClick: () => goToPage('visible-item-limit'),
                  }}
                />
              )}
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
              id: 'move-to-tab',
              label: t`Move to tab`,
              Icon: IconFolderSymlink,
              isDisabled: tabOptions.every((option) => option.isDisabled),
              hasSubMenu: true,
              onClick: () => goToPage('tabs'),
            }}
          />
          {!isDefined(visibilityOption) && (
            <NavigationMenuItemSelectableItem item={removeOption} />
          )}
        </Dropdown.Section>
        {isDefined(visibilityOption) && (
          <>
            <Dropdown.Separator />
            <Dropdown.Section>
              <NavigationMenuItemSelectableItem item={visibilityOption} />
              <NavigationMenuItemSelectableItem item={removeOption} />
            </Dropdown.Section>
          </>
        )}
      </Dropdown.Page>
      {isVisibleItemLimitEditable && (
        <Dropdown.Page id="visible-item-limit">
          <Dropdown.Back>{t`Show`}</Dropdown.Back>
          <NavigationMenuSectionVisibleItemLimitEditor
            sectionId={section.id}
            visibleItemLimit={visibleItemLimit}
            onSubmit={onClose}
          />
        </Dropdown.Page>
      )}
      {isDefined(visibilityOption) && (
        <Dropdown.Page id="visibility">
          <Dropdown.Back>{visibilityOption.label}</Dropdown.Back>
          <NavigationMenuItemVisibilityEditor item={section} />
        </Dropdown.Page>
      )}
      <Dropdown.Page id="tabs">
        <Dropdown.Back>{t`Move to tab`}</Dropdown.Back>
        <Dropdown.Section scrollable>
          {tabOptions.map((option) => (
            <NavigationMenuItemSelectableItem key={option.id} item={option} />
          ))}
        </Dropdown.Section>
      </Dropdown.Page>
    </>
  );
};
