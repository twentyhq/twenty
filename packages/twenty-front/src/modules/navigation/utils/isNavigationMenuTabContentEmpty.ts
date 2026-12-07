import { filterReadableNavigationMenuItems } from '@/navigation-menu-item/common/utils/filterReadableNavigationMenuItems';
import { groupNavigationMenuItemsByContainer } from '@/navigation-menu-item/common/utils/groupNavigationMenuItemsByContainer';
import { isNavigationMenuItemBuiltInSection } from '@/navigation-menu-item/common/utils/isNavigationMenuItemBuiltInSection';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

type TabContentItem = Pick<
  NavigationMenuItem,
  'id' | 'type' | 'userWorkspaceId' | 'parentId'
>;

type IsNavigationMenuTabContentEmptyArgs<TItem extends TabContentItem> = {
  topLevelItems: Pick<NavigationMenuItem, 'id'>[];
  sections: Pick<NavigationMenuItem, 'id' | 'type' | 'builtInSectionKey'>[];
  navigationMenuItems: TItem[];
  isItemReadable: (item: TItem) => boolean;
  isBuiltInSectionAvailable: (
    builtInSectionKey: string | null | undefined,
  ) => boolean;
};

export const isNavigationMenuTabContentEmpty = <TItem extends TabContentItem>({
  topLevelItems,
  sections,
  navigationMenuItems,
  isItemReadable,
  isBuiltInSectionAvailable,
}: IsNavigationMenuTabContentEmptyArgs<TItem>) => {
  const isSectionEmpty = (
    section: IsNavigationMenuTabContentEmptyArgs<TItem>['sections'][number],
  ) => {
    if (isNavigationMenuItemBuiltInSection(section)) {
      return !isBuiltInSectionAvailable(section.builtInSectionKey);
    }

    const { filteredTopLevelItems } = filterReadableNavigationMenuItems({
      ...groupNavigationMenuItemsByContainer({
        items: navigationMenuItems,
        containerId: section.id,
      }),
      isItemReadable,
    });

    return filteredTopLevelItems.length === 0;
  };

  return topLevelItems.length === 0 && sections.every(isSectionEmpty);
};
