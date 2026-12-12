import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { PaneNavigatorProvider } from '@/pane-page/components/PaneNavigatorProvider';
import { type PanePagePlacement } from '@/pane-page/types/PanePagePlacement';

type CommandPaneNavigatorProviderProps = {
  sourcePanePage: PanePagePlacement | null;
  children: ReactNode;
};

export const CommandPaneNavigatorProvider = ({
  sourcePanePage,
  children,
}: CommandPaneNavigatorProviderProps) => {
  if (!isDefined(sourcePanePage)) {
    return <>{children}</>;
  }

  return (
    <PaneNavigatorProvider
      panePosition={sourcePanePage.panePosition}
      panePageId={sourcePanePage.panePageId}
    >
      {children}
    </PaneNavigatorProvider>
  );
};
