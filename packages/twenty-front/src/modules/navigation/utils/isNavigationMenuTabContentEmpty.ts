import { filterReadableNavigationMenuItems } from '@/navigation-menu-item/common/utils/filterReadableNavigationMenuItems';
import { groupNavigationMenuItemsByContainer } from '@/navigation-menu-item/common/utils/groupNavigationMenuItemsByContainer';
import { isNavigationMenuItemBuiltInSection } from '@/navigation-menu-item/common/utils/isNavigationMenuItemBuiltInSection';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

type TabContentItem = Pick<
  NavigationMenuItem,
  'id' | 'type' | 'userWorkspaceId' | 'parentId'
>;

export const isNavigationMenuTabContentEmpty = <TItem extends TabContentItem>({
  topLevelItems,
  sections,
  navigationMenuItems,
  isItemReadable,
  isBuiltInSectionAvailable,
}: {
  topLevelItems: Pick<NavigationMenuItem, 'id'>[];
  sections: Pick<NavigationMenuItem, 'id' | 'type' | 'builtInSectionKey'>[];
  navigationMenuItems: TItem[];
  isItemReadable: (item: TItem) => boolean;
  isBuiltInSectionAvailable: (
    builtInSectionKey: string | null | undefined,
  ) => boolean;
}) =>
  topLevelItems.length === 0 &&
  sections.every((section) =>
    isNavigationMenuItemBuiltInSection(section)
      ? !isBuiltInSectionAvailable(section.builtInSectionKey)
      : filterReadableNavigationMenuItems({
          ...groupNavigationMenuItemsByContainer({
            items: navigationMenuItems,
            containerId: section.id,
          }),
          isItemReadable,
        }).filteredTopLevelItems.length === 0,
  );
