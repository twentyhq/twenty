import { styled } from '@linaria/react';
import { type ReactNode, useRef, useState } from 'react';

import { useNavigationDrawerExpanded } from '@/ui/navigation/navigation-drawer/hooks/useNavigationDrawerExpanded';
import { ResizablePanelWidthChangeEffect } from '@/ui/layout/resizable-panel/components/ResizablePanelWidthChangeEffect';
import { useResizablePanelWidthChange } from '@/ui/layout/resizable-panel/hooks/useResizablePanelWidthChange';
import { NAVIGATION_DRAWER_WIDTH_CHANGE_SOURCE } from '@/ui/navigation/navigation-drawer/constants/NavigationDrawerWidthChangeSource';
import { ResizeHandle } from 'twenty-ui/primitives/layout';
import { useLingui } from '@lingui/react/macro';
import { getUiZoom } from '@/ui/theme/utils/getUiZoom';
import { NAVIGATION_DRAWER_COLLAPSED_WIDTH } from '@/ui/navigation/navigation-drawer/constants/NavigationDrawerCollapsedWidth';
import { NAVIGATION_DRAWER_CONSTRAINTS } from '@/ui/navigation/navigation-drawer/constants/NavigationDrawerConstraints';
import { NavigationDrawerWidthEffect } from '@/ui/navigation/components/NavigationDrawerWidthEffect';
import { NAVIGATION_DRAWER_CLICK_OUTSIDE_ID } from '@/ui/navigation/navigation-drawer/constants/NavigationDrawerClickOutsideId';
import { isNavigationDrawerExpandedState } from '@/ui/navigation/states/isNavigationDrawerExpanded';
import { navigationDrawerActiveTabState } from '@/ui/navigation/states/navigationDrawerActiveTabState';
import { NAVIGATION_DRAWER_TABS } from '@/ui/navigation/states/navigationDrawerTabs';
import {
  NAVIGATION_DRAWER_WIDTH_VAR,
  navigationDrawerWidthState,
} from '@/ui/navigation/states/navigationDrawerWidthState';
import { shouldFocusNavigationDrawerExpandButtonState } from '@/ui/navigation/navigation-drawer/states/shouldFocusNavigationDrawerExpandButtonState';
import { useIsMobile } from 'twenty-ui/utilities';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { MOBILE_VIEWPORT, themeCssVariables } from 'twenty-ui/theme';

export type NavigationDrawerProps = {
  children?: ReactNode;
  className?: string;
  header?: ReactNode;
};

const StyledAnimatedContainer = styled.div<{
  isExpanded: boolean;
  isResizing: boolean;
}>`
  height: 100%;
  max-height: 100%;
  overflow: clip;
  position: relative;
  transition: ${({ isResizing }) =>
    isResizing
      ? 'none'
      : `width calc(${themeCssVariables.animation.duration.normal} * 1s)`};
  width: ${({ isExpanded }) =>
    isExpanded
      ? `var(${NAVIGATION_DRAWER_WIDTH_VAR})`
      : `${NAVIGATION_DRAWER_COLLAPSED_WIDTH}px`};

  @media (max-width: ${MOBILE_VIEWPORT}px) {
    width: ${({ isExpanded }) =>
      isExpanded ? 'calc(100vw / var(--t-zoom, 1))' : '0'};
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const StyledContainer = styled.div<{
  isExpanded?: boolean;
}>`
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  height: 100%;
  padding-bottom: ${themeCssVariables.spacing[4]};
  width: ${({ isExpanded }) =>
    isExpanded ? `var(${NAVIGATION_DRAWER_WIDTH_VAR})` : '100%'};
  @media (max-width: ${MOBILE_VIEWPORT}px) {
    width: 100%;
  }
`;

const StyledContent = styled.div<{ isExpanded: boolean }>`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  min-height: 0;
  padding-left: ${({ isExpanded }) =>
    isExpanded
      ? themeCssVariables.spacing['1.5']
      : themeCssVariables.spacing[2]};

  @media (max-width: ${MOBILE_VIEWPORT}px) {
    gap: ${themeCssVariables.spacing[4]};
    padding-left: ${themeCssVariables.spacing[2]};
    padding-right: ${themeCssVariables.spacing[2]};
  }
`;

export const NavigationDrawer = ({
  children,
  className,
  header,
}: NavigationDrawerProps) => {
  const { t } = useLingui();
  const resizeHandleRef = useRef<HTMLDivElement>(null);
  const [isResizing, setIsResizing] = useState(false);
  const [liveWidth, setLiveWidth] = useState<number | null>(null);
  const isMobile = useIsMobile();
  const isExpanded = useNavigationDrawerExpanded();

  const [isNavigationDrawerExpanded, setIsNavigationDrawerExpanded] =
    useAtomState(isNavigationDrawerExpandedState);
  const [navigationDrawerWidth, setNavigationDrawerWidth] = useAtomState(
    navigationDrawerWidthState,
  );
  const setNavigationDrawerActiveTab = useSetAtomState(
    navigationDrawerActiveTabState,
  );
  const setShouldFocusNavigationDrawerExpandButton = useSetAtomState(
    shouldFocusNavigationDrawerExpandButtonState,
  );
  const { startWidthChange, stopWidthChange, widthTransitionHandlers } =
    useResizablePanelWidthChange(NAVIGATION_DRAWER_WIDTH_CHANGE_SOURCE);

  const handleCollapse = () => {
    setShouldFocusNavigationDrawerExpandButton(
      resizeHandleRef.current === document.activeElement,
    );
    setIsNavigationDrawerExpanded(false);
    setLiveWidth(null);
    setNavigationDrawerActiveTab(NAVIGATION_DRAWER_TABS.NAVIGATION_MENU);
    setIsResizing(false);
    stopWidthChange();
  };

  const handleWidthChange = (width: number) => {
    setNavigationDrawerWidth(width);
    setLiveWidth(null);
    setIsResizing(false);
    stopWidthChange();
  };

  const handleWidthPreview = (width: number) => {
    setLiveWidth(width);
    document.documentElement.style.setProperty(
      NAVIGATION_DRAWER_WIDTH_VAR,
      `${width}px`,
    );
  };

  const handleResizeEnd = () => {
    setLiveWidth(null);
    setIsResizing(false);
    stopWidthChange();
  };

  const handleResizeStart = () => {
    setIsResizing(true);
    startWidthChange();
  };

  return (
    <>
      <NavigationDrawerWidthEffect />
      <ResizablePanelWidthChangeEffect
        source={NAVIGATION_DRAWER_WIDTH_CHANGE_SOURCE}
      />
      <StyledAnimatedContainer
        className={className}
        data-click-outside-id={NAVIGATION_DRAWER_CLICK_OUTSIDE_ID}
        isExpanded={isExpanded}
        isResizing={isResizing}
        onTransitionRun={widthTransitionHandlers.onTransitionRun}
        onTransitionEnd={widthTransitionHandlers.onTransitionEnd}
        onTransitionCancel={widthTransitionHandlers.onTransitionCancel}
      >
        <StyledContainer isExpanded={isExpanded}>
          {header}
          <StyledContent isExpanded={isExpanded}>{children}</StyledContent>
        </StyledContainer>

        {isNavigationDrawerExpanded && !isMobile && (
          <ResizeHandle
            ref={resizeHandleRef}
            edge="right"
            min={NAVIGATION_DRAWER_CONSTRAINTS.min}
            max={NAVIGATION_DRAWER_CONSTRAINTS.max}
            value={liveWidth ?? navigationDrawerWidth}
            onValueChange={handleWidthPreview}
            onValueCommitted={handleWidthChange}
            onActivate={handleCollapse}
            children={null}
            aria-label={t`Resize navigation drawer`}
            scale={getUiZoom}
            onResizeEnd={handleResizeEnd}
            onResizeStart={handleResizeStart}
          />
        )}
      </StyledAnimatedContainer>
    </>
  );
};
