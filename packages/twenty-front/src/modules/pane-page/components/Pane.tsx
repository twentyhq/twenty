import { styled } from '@linaria/react';
import { useStore } from 'jotai';
import { type Path } from 'react-router-dom';

import { WorkspaceRoutes } from '@/app/routing/components/WorkspaceRoutes';
import { contextStoreEntryIdByInstanceIdFamilySelector } from '@/context-store/states/selectors/contextStoreEntryIdByInstanceIdFamilySelector';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { PaneNavigatorProvider } from '@/pane-page/components/PaneNavigatorProvider';
import { PanePageUnavailable } from '@/pane-page/components/PanePageUnavailable';
import { SPLIT_VIEW_LIST_PANE_WIDTH_CONSTRAINTS } from '@/pane-page/constants/SplitViewListPaneWidthConstraints';
import { SPLIT_VIEW_LIST_PANE_WIDTH_CSS_VARIABLE } from '@/pane-page/constants/SplitViewListPaneWidthCssVariable';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { setFocusedPanePosition } from '@/pane-page/utils/setFocusedPanePosition';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

import '@/pane-page/components/pane-transitions.css';

const StyledPane = styled.div<{
  panePageId: string;
  panePosition: PanePosition;
}>`
  display: flex;
  flex: 1 1 0;
  min-height: 0;
  min-width: 0;

  &[data-has-list-pane-width='true'] {
    flex: 0 0
      var(
        ${SPLIT_VIEW_LIST_PANE_WIDTH_CSS_VARIABLE},
        ${SPLIT_VIEW_LIST_PANE_WIDTH_CONSTRAINTS.default}px
      );
  }

  :root:active-view-transition-type(split-view) & {
    view-transition-class: split-pane
      ${({ panePosition }) => `${panePosition}-pane`};
    view-transition-name: ${({ panePageId }) => `pane-${panePageId}`};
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
  hasListPaneWidth?: boolean;
};

export const Pane = ({
  panePosition,
  location,
  hasListPaneWidth = false,
}: PaneProps) => {
  const store = useStore();
  const panePageId = useAtomFamilySelectorValue(
    contextStoreEntryIdByInstanceIdFamilySelector,
    panePosition,
  );

  const focusPane = () => setFocusedPanePosition({ store, panePosition });

  return (
    <ContextStoreComponentInstanceContext.Provider
      value={CONTEXT_STORE_INSTANCE_BY_PANE_POSITION[panePosition]}
    >
      <PaneNavigatorProvider panePosition={panePosition}>
        <StyledPane
          panePosition={panePosition}
          panePageId={panePageId}
          data-has-list-pane-width={hasListPaneWidth}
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
