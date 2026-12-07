import { isNavigationMenuItemBuiltInSection } from '@/navigation-menu-item/common/utils/isNavigationMenuItemBuiltInSection';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

export const isNavigationMenuTabContentEmpty = ({
  topLevelItems,
  sections,
  visibleNavigationMenuItems,
}: {
  topLevelItems: Pick<NavigationMenuItem, 'id'>[];
  sections: Pick<NavigationMenuItem, 'id' | 'type' | 'builtInSectionKey'>[];
  visibleNavigationMenuItems: Pick<NavigationMenuItem, 'parentId'>[];
}) =>
  topLevelItems.length === 0 &&
  sections.every(
    (section) =>
      !isNavigationMenuItemBuiltInSection(section) &&
      !visibleNavigationMenuItems.some(
        (navigationMenuItem) => navigationMenuItem.parentId === section.id,
      ),
  );
