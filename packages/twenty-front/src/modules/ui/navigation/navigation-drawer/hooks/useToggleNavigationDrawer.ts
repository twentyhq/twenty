import { isNavigationDrawerExpandedState } from '@/ui/navigation/states/isNavigationDrawerExpanded';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';

export const useToggleNavigationDrawer = () => {
  const [isNavigationDrawerExpanded, setIsNavigationDrawerExpanded] =
    useAtomState(isNavigationDrawerExpandedState);

  const toggleNavigationDrawer = () => {
    setIsNavigationDrawerExpanded((previousIsExpanded) => !previousIsExpanded);
  };

  return { isNavigationDrawerExpanded, toggleNavigationDrawer };
};
