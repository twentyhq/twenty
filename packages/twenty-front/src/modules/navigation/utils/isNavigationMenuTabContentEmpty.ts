import { filterReadableNavigationMenuItems } from '@/navigation-menu-item/common/utils/filterReadableNavigationMenuItems';
import { groupNavigationMenuItemsByContainer } from '@/navigation-menu-item/common/utils/groupNavigationMenuItemsByContainer';
import { isNavigationMenuItemBuiltInSection } from '@/navigation-menu-item/common/utils/isNavigationMenuItemBuiltInSection';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

type TabContentItem = Pick<
  NavigationMenuItem,
  'id' | 'type' | 'userWorkspaceId' | 'parentId'
>;

export const isNavigationMenuTabContentEmpty = <TItem extends TabContentItem>({
  tabId,
  sections,
  navigationMenuItems,
  isItemReadable,
  isBuiltInSectionAvailable,
}: {
  tabId: string | null;
  sections: Pick<NavigationMenuItem, 'id' | 'type' | 'builtInSectionKey'>[];
  navigationMenuItems: TItem[];
  isItemReadable: (item: TItem) => boolean;
  isBuiltInSectionAvailable: (
    builtInSectionKey: string | null | undefined,
  ) => boolean;
}) => {
  const isContainerEmpty = (containerId: string | null) =>
    filterReadableNavigationMenuItems({
      ...groupNavigationMenuItemsByContainer({
        items: navigationMenuItems,
        containerId,
      }),
      isItemReadable,
    }).filteredTopLevelItems.length === 0;

  const isSectionEmpty = (section: (typeof sections)[number]) =>
    isNavigationMenuItemBuiltInSection(section)
      ? !isBuiltInSectionAvailable(section.builtInSectionKey)
      : isContainerEmpty(section.id);

  return isContainerEmpty(tabId) && sections.every(isSectionEmpty);
};
