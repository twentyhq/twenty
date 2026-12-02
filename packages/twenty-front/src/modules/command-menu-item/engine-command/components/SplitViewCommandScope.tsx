import { type ReactNode } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';

import { SplitViewPaneProvider } from '@/object-record/record-split-view/components/SplitViewPaneProvider';
import { useSplitViewPaneVisibility } from '@/object-record/record-split-view/hooks/useSplitViewPaneVisibility';
import { useSplitViewRoute } from '@/object-record/record-split-view/hooks/useSplitViewRoute';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';

type SplitViewCommandScopeProps = {
  pane: SplitViewPane;
  children: ReactNode;
};

export const SplitViewCommandScope = ({
  pane,
  children,
}: SplitViewCommandScopeProps) => {
  const splitView = useSplitViewRoute();
  const location = useLocation();
  const visibility = useSplitViewPaneVisibility(
    splitView?.paneLocations.firstPaneLocation,
  );
  const paneLocation =
    pane === 'first'
      ? splitView?.paneLocations.firstPaneLocation
      : splitView?.paneLocations.secondPaneLocation;

  return (
    <SplitViewPaneProvider
      pane={pane}
      splitView={splitView}
      visibility={visibility}
    >
      <Routes location={paneLocation ?? location}>
        <Route path="*" element={children} />
      </Routes>
    </SplitViewPaneProvider>
  );
};
