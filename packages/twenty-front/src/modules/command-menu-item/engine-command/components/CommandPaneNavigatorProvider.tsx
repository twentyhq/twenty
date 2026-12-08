import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { PaneNavigatorProvider } from '@/pane-page/components/PaneNavigatorProvider';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { type PanePagePlacement } from '@/pane-page/types/PanePagePlacement';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type CommandPaneNavigatorProviderProps = {
  sourcePanePage: PanePagePlacement | null;
  children: ReactNode;
};

export const CommandPaneNavigatorProvider = ({
  sourcePanePage,
  children,
}: CommandPaneNavigatorProviderProps) => {
  const panePageHistory = useAtomStateValue(panePageHistoryState);

  if (!isDefined(sourcePanePage)) {
    return <>{children}</>;
  }

  return (
    <PaneNavigatorProvider
      panePosition={sourcePanePage.panePosition}
      panePageId={sourcePanePage.panePageId}
      isInSplitView={isDefined(
        getCurrentPanePageHistoryEntry(panePageHistory)?.panePageIds.second,
      )}
    >
      {children}
    </PaneNavigatorProvider>
  );
};
