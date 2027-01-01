import { styled } from '@linaria/react';
import { useStore } from 'jotai';
import { type ReactNode, useContext, useState } from 'react';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { CloseSecondPaneShortcutEffect } from '@/pane-page/components/CloseSecondPaneShortcutEffect';
import { PaneWidthEffect } from '@/pane-page/components/PaneWidthEffect';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { splitViewSlidingPaneState } from '@/pane-page/states/splitViewSlidingPaneState';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { getPushedOutPanePosition } from '@/pane-page/utils/getPushedOutPanePosition';
import { setFocusedPanePosition } from '@/pane-page/utils/setFocusedPanePosition';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { SIDE_PANEL_WIDTH_VAR } from '@/side-panel/states/sidePanelWidthState';
import { PAGE_CARD_FRAME_VARIABLES } from '@/ui/layout/page/constants/PageCardFrameVariables';
import { IsHotkeyBoundaryActiveContext } from '@/ui/utilities/hotkey/contexts/IsHotkeyBoundaryActiveContext';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

import '@/pane-page/components/pane-transitions.css';

const StyledPane = styled.div`
  box-sizing: border-box;
  display: flex;
  flex: 1 1 0;
  min-height: 0;
  min-width: 0;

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

type PaneContainerProps = {
  panePosition: PanePosition;
  isSplitViewDisplayed: boolean;
  children: ReactNode;
};

export const PaneContainer = ({
  panePosition,
  isSplitViewDisplayed,
  children,
}: PaneContainerProps) => {
  const store = useStore();
  const pane = useContext(PaneContext);
  const isSidePanelOpened = useAtomStateValue(isSidePanelOpenedState);
  const focusedPanePosition = useAtomStateValue(focusedPanePositionState);
  const splitViewSlidingPane = useAtomStateValue(splitViewSlidingPaneState);
  const [paneElement, setPaneElement] = useState<HTMLDivElement | null>(null);

  assertIsDefinedOrThrow(pane);

  const pushedOutPanePosition = getPushedOutPanePosition({
    isSplitViewDisplayed,
    isSidePanelOpened,
    focusedPanePosition,
  });
  const isPushedOut = pushedOutPanePosition === panePosition;
  const isOtherPanePushedOut = isDefined(pushedOutPanePosition) && !isPushedOut;
  const isSliding = splitViewSlidingPane?.position === panePosition;
  const isFocusedSecondPane =
    panePosition === 'second' && focusedPanePosition === 'second';

  const focusPane = () => setFocusedPanePosition({ store, panePosition });

  return (
    <StyledPane
      ref={setPaneElement}
      data-pane-position={panePosition}
      data-framed={isSplitViewDisplayed && !isOtherPanePushedOut}
      data-sliding={isSliding}
      data-clears-side-panel={
        isSliding && isPushedOut && panePosition === 'second'
      }
      inert={isPushedOut}
      onPointerDownCapture={focusPane}
      onFocusCapture={focusPane}
    >
      <PaneWidthEffect paneElement={paneElement} panePosition={panePosition} />
      <IsHotkeyBoundaryActiveContext.Provider value={pane.isFocused}>
        {children}
        {isFocusedSecondPane && <CloseSecondPaneShortcutEffect />}
      </IsHotkeyBoundaryActiveContext.Provider>
    </StyledPane>
  );
};
