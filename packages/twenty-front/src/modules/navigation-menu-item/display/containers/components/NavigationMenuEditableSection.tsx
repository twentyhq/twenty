import { NavigationMenuContainerEditableItems } from '@/navigation-menu-item/display/containers/components/NavigationMenuContainerEditableItems';
import { type NamedNavigationMenuItem } from '@/navigation-menu-item/common/types/NamedNavigationMenuItem';
import { useNavigationMenuContainerItems } from '@/navigation-menu-item/display/hooks/useNavigationMenuContainerItems';
import { getNavigationMenuSectionNavigationSectionId } from '@/navigation-menu-item/display/utils/getNavigationMenuSectionNavigationSectionId';
import { NavigationMenuItemSection } from '@/navigation-menu-item/display/sections/components/NavigationMenuItemSection';
import { StyledNavigationMenuItemSectionContentGapOffset } from '@/navigation-menu-item/display/sections/components/StyledNavigationMenuItemSectionContentGapOffset';
import { NavigationMenuSectionMenu } from '@/navigation-menu-item/edit/components/NavigationMenuSectionMenu';
import { useNavigationSection } from '@/ui/navigation/navigation-drawer/hooks/useNavigationSection';

type NavigationMenuEditableSectionProps = {
  section: Pick<
    NamedNavigationMenuItem,
    | 'id'
    | 'name'
    | 'icon'
    | 'parentId'
    | 'type'
    | 'builtInSectionKey'
    | 'visibleItemLimit'
  >;
};

export const NavigationMenuEditableSection = ({
  section,
}: NavigationMenuEditableSectionProps) => {
  const { isNavigationSectionOpen, toggleNavigationSection } =
    useNavigationSection(getNavigationMenuSectionNavigationSectionId(section));
  const { topLevelItems, folderChildrenById } = useNavigationMenuContainerItems(
    section.id,
  );
  const isSettingsSection = section.builtInSectionKey === 'settings';

  return (
    <NavigationMenuItemSection
      title={section.name}
      isOpen={isNavigationSectionOpen}
      onToggle={() => toggleNavigationSection()}
      rightIcon={<NavigationMenuSectionMenu section={section} />}
      alwaysShowRightIcon
      contentWrapper={(children) => (
        <StyledNavigationMenuItemSectionContentGapOffset>
          {children}
        </StyledNavigationMenuItemSectionContentGapOffset>
      )}
    >
      <NavigationMenuContainerEditableItems
        containerId={section.id}
        topLevelItems={topLevelItems}
        folderChildrenById={folderChildrenById}
        hasAddItemRow={!isSettingsSection}
      />
    </NavigationMenuItemSection>
  );
};
