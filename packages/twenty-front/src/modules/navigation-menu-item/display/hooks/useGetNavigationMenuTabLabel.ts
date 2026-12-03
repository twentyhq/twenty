import { useGetNavigationMenuTabDisplay } from '@/navigation-menu-item/display/hooks/useGetNavigationMenuTabDisplay';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

export const useGetNavigationMenuTabLabel = () => {
  const getNavigationMenuTabDisplay = useGetNavigationMenuTabDisplay();

  return (
    tab: Pick<NavigationMenuItem, 'name'> &
      Partial<Pick<NavigationMenuItem, 'icon' | 'universalIdentifier'>>,
  ) => getNavigationMenuTabDisplay({ icon: null, ...tab }).label;
};
