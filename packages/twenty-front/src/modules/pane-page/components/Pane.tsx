import { styled } from '@linaria/react';
import { useStore } from 'jotai';
import { type Path } from 'react-router-dom';

import { WorkspaceRoutes } from '@/app/routing/components/WorkspaceRoutes';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { PaneNavigatorProvider } from '@/pane-page/components/PaneNavigatorProvider';
import { PanePageUnavailable } from '@/pane-page/components/PanePageUnavailable';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { setFocusedPanePosition } from '@/pane-page/utils/setFocusedPanePosition';

import '@/pane-page/components/pane-transitions.css';

const StyledPane = styled.div`
  display: flex;
  flex: 1 1 0;
  min-height: 0;
  min-width: 0;

  :root:active-view-transition-type(split-view) &[data-pane-position='first'] {
    view-transition-class: split-pane first-pane;
    view-transition-name: first-pane;
  }

  :root:active-view-transition-type(split-view) &[data-pane-position='second'] {
    view-transition-class: split-pane second-pane;
    view-transition-name: second-pane;
  }

  :root:active-view-transition-type(promote-second-pane)
    &[data-pane-position='first'] {
    view-transition-name: second-pane;
  }

  :root:active-view-transition-type(promote-second-pane)
    &[data-pane-position='second'] {
    view-transition-name: incoming-pane;
  }

  @media print {
    display: block;
    min-height: auto;
    min-width: auto;
  }
`;

const CONTEXT_STORE_INSTANCE_BY_PANE_POSITION = {
  first: { instanceId: 'first' },
  second: { instanceId: 'second' },
} satisfies Record<PanePosition, { instanceId: PanePosition }>;

type PaneProps = {
  panePosition: PanePosition;
  location: Path;
};

export const Pane = ({ panePosition, location }: PaneProps) => {
  const store = useStore();

  const focusPane = () => setFocusedPanePosition({ store, panePosition });

  return (
    <ContextStoreComponentInstanceContext.Provider
      value={CONTEXT_STORE_INSTANCE_BY_PANE_POSITION[panePosition]}
    >
      <PaneNavigatorProvider panePosition={panePosition}>
        <StyledPane
          data-pane-position={panePosition}
          onPointerDownCapture={focusPane}
          onFocusCapture={focusPane}
        >
          <WorkspaceRoutes
            location={location}
            fallback={<PanePageUnavailable />}
          />
        </StyledPane>
      </PaneNavigatorProvider>
    </ContextStoreComponentInstanceContext.Provider>
  );
};
