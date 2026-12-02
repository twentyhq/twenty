import { isNavigationMenuItemBuiltInSection } from '@/navigation-menu-item/common/utils/isNavigationMenuItemBuiltInSection';
import { NavigationMenuBuiltInSection } from '@/navigation-menu-item/display/built-in-sections/components/NavigationMenuBuiltInSection';
import { NavigationMenuEditableBuiltInSection } from '@/navigation-menu-item/display/built-in-sections/components/NavigationMenuEditableBuiltInSection';
import { NavigationMenuEditableSection } from '@/navigation-menu-item/display/containers/components/NavigationMenuEditableSection';
import { NavigationMenuSection } from '@/navigation-menu-item/display/containers/components/NavigationMenuSection';
import { NavigationMenuSectionModeTransition } from '@/navigation-menu-item/display/containers/components/NavigationMenuSectionModeTransition';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

type NavigationMenuSectionRendererProps = {
  section: NavigationMenuItem;
  isEditable: boolean;
};

export const NavigationMenuSectionRenderer = ({
  section,
  isEditable,
}: NavigationMenuSectionRendererProps) => {
  const namedSection = { ...section, name: section.name ?? '' };

  const renderSection = () => {
    if (isNavigationMenuItemBuiltInSection(section)) {
      return isEditable ? (
        <NavigationMenuEditableBuiltInSection section={namedSection} />
      ) : (
        <NavigationMenuBuiltInSection section={namedSection} />
      );
    }

    return isEditable ? (
      <NavigationMenuEditableSection section={namedSection} />
    ) : (
      <NavigationMenuSection section={namedSection} />
    );
  };

  return (
    <NavigationMenuSectionModeTransition
      sectionId={section.id}
      isEditable={isEditable}
    >
      {renderSection()}
    </NavigationMenuSectionModeTransition>
  );
};
