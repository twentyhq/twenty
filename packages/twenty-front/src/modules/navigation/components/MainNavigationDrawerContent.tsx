import { MainNavigationDrawerNavigationContent } from '@/navigation/components/MainNavigationDrawerNavigationContent';
import { NavigationDrawerScrollableContent } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerScrollableContent';

export const MainNavigationDrawerContent = () => (
  <NavigationDrawerScrollableContent>
    <MainNavigationDrawerNavigationContent />
  </NavigationDrawerScrollableContent>
);
