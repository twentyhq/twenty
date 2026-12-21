import { styled } from '@linaria/react';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { type Path } from 'react-router-dom';
import { themeCssVariables } from 'twenty-ui/theme';

import { WorkspaceRoutes } from '@/app/routing/components/WorkspaceRoutes';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { PaneNavigatorProvider } from '@/pane-page/components/PaneNavigatorProvider';
import { PanePageUnavailable } from '@/pane-page/components/PanePageUnavailable';
import { SecondPaneHeaderButtons } from '@/pane-page/components/SecondPaneHeaderButtons';
import { paneWidthFamilyState } from '@/pane-page/states/paneWidthFamilyState';
import { splitViewSlidingPaneState } from '@/pane-page/states/splitViewSlidingPaneState';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { setFocusedPanePosition } from '@/pane-page/utils/setFocusedPanePosition';
import { SIDE_PANEL_WIDTH_VAR } from '@/side-panel/states/sidePanelWidthState';
import { PAGE_CARD_FRAME_VARIABLES } from '@/ui/layout/page/constants/PageCardFrameVariables';
import { PageHeaderLeadingActionsContext } from '@/ui/layout/contexts/PageHeaderLeadingActionsContext';

import { getUiZoom } from '@/ui/theme/utils/getUiZoom';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';

import '@/pane-page/components/pane-transitions.css';

const StyledPane = styled.div`
  box-sizing: border-box;
  display: flex;
  flex: 1 1 0;
  min-height: 0;
  min-width: 0;

  /* A strip of the app frame separates two visible panes, which are rounded where they meet it */
  &[data-framed='true'][data-pane-position='first'] {
    ${PAGE_CARD_FRAME_VARIABLES.borderWidth}: 0 1px;
    ${PAGE_CARD_FRAME_VARIABLES.inlineEndRadius}: ${themeCssVariables.border.radius.md};

    padding-inline-end: ${themeCssVariables.spacing[1]};
  }

  &[data-framed='true'][data-pane-position='second'] {
    ${PAGE_CARD_FRAME_VARIABLES.inlineStartRadius}: ${themeCssVariables.border.radius.md};

    padding-inline-start: ${themeCssVariables.spacing[1]};
  }

  &[data-sliding='true'] {
    transition: margin calc(${themeCssVariables.animation.duration.normal} * 1s);
  }

  /* Margins, not a transform, keep the pane in step with the side panel opening before it */
  &[data-clears-side-panel='true'] {
    margin-inline: var(${SIDE_PANEL_WIDTH_VAR})
      calc(-1 * var(${SIDE_PANEL_WIDTH_VAR}));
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

const CONTEXT_STORE_INSTANCE_BY_PANE_POSITION = {
  first: { instanceId: 'first' },
  second: { instanceId: 'second' },
} satisfies Record<PanePosition, { instanceId: PanePosition }>;

const PANE_HEADER_LEADING_ACTIONS = <SecondPaneHeaderButtons />;

type PaneProps = {
  panePosition: PanePosition;
  location: Path;
  isPushedOut?: boolean;
  isFramed?: boolean;
};

export const Pane = ({
  panePosition,
  location,
  isPushedOut = false,
  isFramed = false,
}: PaneProps) => {
  const store = useStore();
  const splitViewSlidingPane = useAtomStateValue(splitViewSlidingPaneState);
  const isSliding = splitViewSlidingPane?.position === panePosition;

  const setPaneWidth = useSetAtomFamilyState(
    paneWidthFamilyState,
    panePosition,
  );

  // A ref callback measures before the first paint, so the page never renders for the wrong width
  const observePaneWidth = useCallback(
    (paneElement: HTMLDivElement) => {
      const measurePaneWidth = () =>
        setPaneWidth(paneElement.getBoundingClientRect().width / getUiZoom());

      measurePaneWidth();

      const resizeObserver = new ResizeObserver(measurePaneWidth);

      resizeObserver.observe(paneElement);

      return () => resizeObserver.disconnect();
    },
    [setPaneWidth],
  );

  const focusPane = () => setFocusedPanePosition({ store, panePosition });

  return (
    <ContextStoreComponentInstanceContext.Provider
      value={CONTEXT_STORE_INSTANCE_BY_PANE_POSITION[panePosition]}
    >
      <PaneNavigatorProvider panePosition={panePosition}>
        <StyledPane
          ref={observePaneWidth}
          data-pane-position={panePosition}
          data-framed={isFramed}
          data-sliding={isSliding}
          data-clears-side-panel={
            isSliding && isPushedOut && panePosition === 'second'
          }
          inert={isPushedOut}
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
