import { type ReactNode } from 'react';
import { type Path } from 'react-router-dom';

import { WorkspaceRoutes } from '@/app/routing/components/WorkspaceRoutes';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { OpenInFullPageShortcutEffect } from '@/pane-page/components/OpenInFullPageShortcutEffect';
import { PaneContainer } from '@/pane-page/components/PaneContainer';
import { PaneNavigatorProvider } from '@/pane-page/components/PaneNavigatorProvider';
import { PanePageUnavailable } from '@/pane-page/components/PanePageUnavailable';
import { SecondPaneHeaderButtons } from '@/pane-page/components/SecondPaneHeaderButtons';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { PageHeaderLeadingActionsContext } from '@/ui/layout/contexts/PageHeaderLeadingActionsContext';

const CONTEXT_STORE_INSTANCE_BY_PANE_POSITION = {
  first: { instanceId: 'first' },
  second: { instanceId: 'second' },
} satisfies Record<PanePosition, { instanceId: PanePosition }>;

const HEADER_LEADING_ACTIONS_BY_PANE_POSITION = {
  first: null,
  second: <SecondPaneHeaderButtons />,
} satisfies Record<PanePosition, ReactNode>;

type PaneProps = {
  panePosition: PanePosition;
  location: Path;
  isSplitViewDisplayed: boolean;
};

export const Pane = ({
  panePosition,
  location,
  isSplitViewDisplayed,
}: PaneProps) => (
  <ContextStoreComponentInstanceContext.Provider
    value={CONTEXT_STORE_INSTANCE_BY_PANE_POSITION[panePosition]}
  >
    <PaneNavigatorProvider panePosition={panePosition}>
      <PaneContainer
        panePosition={panePosition}
        isSplitViewDisplayed={isSplitViewDisplayed}
      >
        {panePosition === 'second' && <OpenInFullPageShortcutEffect />}
        <PageHeaderLeadingActionsContext.Provider
          value={HEADER_LEADING_ACTIONS_BY_PANE_POSITION[panePosition]}
        >
          <WorkspaceRoutes
            location={location}
            fallback={<PanePageUnavailable />}
          />
        </PageHeaderLeadingActionsContext.Provider>
      </PaneContainer>
    </PaneNavigatorProvider>
  </ContextStoreComponentInstanceContext.Provider>
);
