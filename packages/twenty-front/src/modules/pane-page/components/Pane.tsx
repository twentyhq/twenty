import { styled } from '@linaria/react';
import { useStore } from 'jotai';
import { type Path } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { WorkspaceRoutes } from '@/app/routing/components/WorkspaceRoutes';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { PaneNavigatorProvider } from '@/pane-page/components/PaneNavigatorProvider';
import { PanePageUnavailable } from '@/pane-page/components/PanePageUnavailable';
import { SecondPaneHeaderButtons } from '@/pane-page/components/SecondPaneHeaderButtons';
import { SPLIT_VIEW_LIST_PANE_WIDTH_CONSTRAINTS } from '@/pane-page/constants/SplitViewListPaneWidthConstraints';
import { SPLIT_VIEW_LIST_PANE_WIDTH_CSS_VARIABLE } from '@/pane-page/constants/SplitViewListPaneWidthCssVariable';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { PageHeaderLeadingActionsContext } from '@/ui/layout/contexts/PageHeaderLeadingActionsContext';
import { setFocusedPanePosition } from '@/pane-page/utils/setFocusedPanePosition';

import '@/pane-page/components/pane-transitions.css';

const StyledPane = styled.div<{ slidingPaneWidth?: number }>`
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

  [data-side-panel-moving='true'] > & {
    transition: margin calc(${themeCssVariables.animation.duration.normal} * 1s);
  }

  &[data-slide-state='filling'] {
    flex: 1 1 0px;
  }

  &[data-slide-state='out'],
  &[data-slide-state='returning'] {
    flex: 0 0 ${({ slidingPaneWidth }) => slidingPaneWidth ?? 0}px;
  }

  &[data-slide-state='out'][data-pane-position='first'] {
    margin-inline-start: calc(
      -1 * ${({ slidingPaneWidth }) => slidingPaneWidth ?? 0}px
    );
  }

  &[data-slide-state='out'][data-pane-position='second'] {
    margin-inline-end: calc(
      -1 * ${({ slidingPaneWidth }) => slidingPaneWidth ?? 0}px
    );
  }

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

const PANE_HEADER_LEADING_ACTIONS = <SecondPaneHeaderButtons />;

const CONTEXT_STORE_INSTANCE_BY_PANE_POSITION = {
  first: { instanceId: 'first' },
  second: { instanceId: 'second' },
} satisfies Record<PanePosition, { instanceId: PanePosition }>;

type PaneProps = {
  panePosition: PanePosition;
  location: Path;
  hasListPaneWidth?: boolean;
  slide?: { state: 'filling' } | { state: 'out' | 'returning'; width: number };
};

export const Pane = ({
  panePosition,
  location,
  hasListPaneWidth = false,
  slide,
}: PaneProps) => {
  const store = useStore();

  const focusPane = () => setFocusedPanePosition({ store, panePosition });

  return (
    <ContextStoreComponentInstanceContext.Provider
      value={CONTEXT_STORE_INSTANCE_BY_PANE_POSITION[panePosition]}
    >
      <PaneNavigatorProvider panePosition={panePosition}>
        <StyledPane
          data-pane-position={panePosition}
          data-has-list-pane-width={hasListPaneWidth}
          data-slide-state={slide?.state}
          slidingPaneWidth={
            isDefined(slide) && slide.state !== 'filling'
              ? slide.width
              : undefined
          }
          inert={slide?.state === 'out'}
          onPointerDownCapture={focusPane}
          onFocusCapture={focusPane}
        >
          <PageHeaderLeadingActionsContext.Provider
            value={PANE_HEADER_LEADING_ACTIONS}
          >
            <WorkspaceRoutes
              location={location}
              fallback={<PanePageUnavailable />}
            />
          </PageHeaderLeadingActionsContext.Provider>
        </StyledPane>
      </PaneNavigatorProvider>
    </ContextStoreComponentInstanceContext.Provider>
  );
};
