import { type ReactNode } from 'react';

import { PaneNavigatorProvider } from '@/pane-page/components/PaneNavigatorProvider';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type FocusedPaneNavigatorProviderProps = {
  children: ReactNode;
};

export const FocusedPaneNavigatorProvider = ({
  children,
}: FocusedPaneNavigatorProviderProps) => {
  const focusedPanePosition = useAtomStateValue(focusedPanePositionState);

  return (
    <PaneNavigatorProvider panePosition={focusedPanePosition}>
      {children}
    </PaneNavigatorProvider>
  );
};
