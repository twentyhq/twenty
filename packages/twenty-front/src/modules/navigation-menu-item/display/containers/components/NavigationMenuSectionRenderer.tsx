import { isNavigationCustomizationEnabledSelector } from '@/layout-customization/states/isNavigationCustomizationEnabledSelector';
import { isNavigationMenuItemBuiltInSection } from '@/navigation-menu-item/common/utils/isNavigationMenuItemBuiltInSection';
import { NavigationMenuBuiltInSection } from '@/navigation-menu-item/display/built-in-sections/components/NavigationMenuBuiltInSection';
import { NavigationMenuEditableBuiltInSection } from '@/navigation-menu-item/display/built-in-sections/components/NavigationMenuEditableBuiltInSection';
import { NavigationMenuEditableSection } from '@/navigation-menu-item/display/containers/components/NavigationMenuEditableSection';
import { NavigationMenuSection } from '@/navigation-menu-item/display/containers/components/NavigationMenuSection';
import { NavigationMenuSectionModeTransition } from '@/navigation-menu-item/display/containers/components/NavigationMenuSectionModeTransition';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

type NavigationMenuSectionRendererProps = {
  section: NavigationMenuItem;
};

export const NavigationMenuSectionRenderer = ({
  section,
}: NavigationMenuSectionRendererProps) => {
  const isNavigationCustomizationEnabled = useAtomStateValue(
    isNavigationCustomizationEnabledSelector,
  );
  const namedSection = { ...section, name: section.name ?? '' };

  const renderSection = () => {
    if (isNavigationMenuItemBuiltInSection(section)) {
      return isNavigationCustomizationEnabled ? (
        <NavigationMenuEditableBuiltInSection section={namedSection} />
      ) : (
        <NavigationMenuBuiltInSection section={namedSection} />
      );
    }

    return isNavigationCustomizationEnabled ? (
      <NavigationMenuEditableSection section={namedSection} />
    ) : (
      <NavigationMenuSection section={namedSection} />
    );
  };

  return (
    <NavigationMenuSectionModeTransition sectionId={section.id}>
      {renderSection()}
    </NavigationMenuSectionModeTransition>
  );
};
