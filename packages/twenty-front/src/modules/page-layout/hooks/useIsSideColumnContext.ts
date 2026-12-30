import { useIsInPinnedTab } from '@/page-layout/widgets/hooks/useIsInPinnedTab';
import { useIsInNarrowSplitViewPane } from '@/pane-page/hooks/useIsInNarrowSplitViewPane';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useIsMobile } from 'twenty-ui/utilities';

type UseIsSideColumnContextReturn = {
  isInPinnedTab: boolean;
  isMobile: boolean;
  isSideColumnContext: boolean;
};

export const useIsSideColumnContext = (): UseIsSideColumnContextReturn => {
  const { isInPinnedTab } = useIsInPinnedTab();
  const isInSidePanel = useWorkspaceSurface().type === 'side-panel';
  const isMobile = useIsMobile();
  const isInNarrowPane = useIsInNarrowSplitViewPane();

  return {
    isInPinnedTab,
    isMobile,
    isSideColumnContext:
      isInPinnedTab || isMobile || isInSidePanel || isInNarrowPane,
  };
};
