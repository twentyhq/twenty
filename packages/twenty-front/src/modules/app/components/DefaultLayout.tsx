import { AppErrorBoundary } from '@/error-handler/components/AppErrorBoundary';
import { AppFullScreenErrorFallback } from '@/error-handler/components/AppFullScreenErrorFallback';
import { AppPageErrorFallback } from '@/error-handler/components/AppPageErrorFallback';
import { DefaultLayoutNavigationDrawer } from '@/app/components/DefaultLayoutNavigationDrawer';
import { FileUploadProvider } from '@/file-upload/components/FileUploadProvider';
import { InformationBannerIsImpersonating } from '@/information-banner/components/impersonate/InformationBannerIsImpersonating';
import { KeyboardShortcutMenu } from '@/keyboard-shortcut-menu/components/KeyboardShortcutMenu';
import { LayoutCustomizationBar } from '@/layout-customization/components/LayoutCustomizationBar';
import { LAYOUT_CUSTOMIZATION_VIEWPORT_PADDING } from '@/layout-customization/constants/LayoutCustomizationViewportPadding';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { computeLayoutCustomizationFit } from '@/layout-customization/utils/computeLayoutCustomizationFit';
import { MobileNavigationBar } from '@/navigation/components/MobileNavigationBar';
import { PageDragDropProvider } from '@/navigation-menu-item/display/dnd/providers/PageDragDropProvider';
import { NodeDimensionEffect } from '@/ui/utilities/dimensions/components/NodeDimensionEffect';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useIsMobile } from 'twenty-ui/utilities';
import { styled } from '@linaria/react';
import { type CSSProperties, useRef, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledViewport = styled.div`
  background: ${themeCssVariables.grayScale.gray3};
  height: calc(100dvh / var(--t-zoom, 1));
  overflow: clip;
  position: relative;
  transition: background-color
    calc(${themeCssVariables.animation.duration.normal} * 1s) ease-in-out;
  width: 100%;

  &[data-layout-customization] {
    background: ${themeCssVariables.color.blue};
  }

  @media print {
    background: ${themeCssVariables.background.primary};
    height: auto;
    overflow: visible;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const StyledLayout = styled.div`
  background: ${themeCssVariables.grayScale.gray3};
  display: flex;
  flex-direction: column;
  height: calc(100dvh / var(--t-zoom, 1));
  overflow: clip;
  position: relative;
  scrollbar-color: ${themeCssVariables.border.color.medium} transparent;
  scrollbar-width: 4px;
  transform-origin: top left;
  transition:
    transform calc(${themeCssVariables.animation.duration.normal} * 1s)
      ease-in-out,
    border-radius calc(${themeCssVariables.animation.duration.normal} * 1s)
      ease-in-out;
  width: 100%;

  *::-webkit-scrollbar-thumb {
    border-radius: ${themeCssVariables.border.radius.md};
  }

  &[data-layout-customization] {
    border-radius: ${themeCssVariables.border.radius.sm};
    height: var(--layout-customization-height);
    transform: translate(
        var(--layout-customization-offset),
        var(--layout-customization-offset)
      )
      scale(var(--layout-customization-scale));
    width: var(--layout-customization-width);
  }

  @media print {
    background: ${themeCssVariables.background.primary};
    height: auto;
    min-height: 100%;
    overflow: visible;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const StyledPageContainer = styled.div`
  display: flex;
  flex: 1 1 auto;
  flex-direction: row;
  min-height: 0;
  min-width: 0;

  @media print {
    display: block;
    min-height: auto;
    min-width: auto;
    overflow: visible;
  }
`;

const StyledMainContainer = styled.div`
  display: flex;
  flex: 0 1 100%;
  min-width: 0;

  @media print {
    display: block;
    min-width: auto;
    overflow: visible;
  }
`;

export const DefaultLayout = () => {
  const isMobile = useIsMobile();
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });

  const isLayoutScaledDown =
    isLayoutCustomizationModeEnabled && !isMobile && viewportSize.width > 0;

  const layoutFit = computeLayoutCustomizationFit({
    viewportWidth: viewportSize.width,
    viewportHeight: viewportSize.height,
    padding: LAYOUT_CUSTOMIZATION_VIEWPORT_PADDING,
  });

  const layoutFitStyle = isLayoutScaledDown
    ? ({
        '--layout-customization-offset': `${LAYOUT_CUSTOMIZATION_VIEWPORT_PADDING}px`,
        '--layout-customization-scale': layoutFit.scale,
        '--layout-customization-width': `${layoutFit.width}px`,
        '--layout-customization-height': `${layoutFit.height}px`,
      } as CSSProperties)
    : undefined;

  return (
    <>
      <FileUploadProvider>
        <StyledViewport
          ref={viewportRef}
          data-layout-customization={isLayoutScaledDown || undefined}
        >
          <NodeDimensionEffect
            elementRef={viewportRef}
            onDimensionChange={setViewportSize}
          />
          <StyledLayout
            data-layout-customization={isLayoutScaledDown || undefined}
            style={layoutFitStyle}
          >
            <AppErrorBoundary FallbackComponent={AppFullScreenErrorFallback}>
              <InformationBannerIsImpersonating />
              <StyledPageContainer>
                <PageDragDropProvider>
                  <KeyboardShortcutMenu />
                  <DefaultLayoutNavigationDrawer />
                  <StyledMainContainer>
                    <AppErrorBoundary FallbackComponent={AppPageErrorFallback}>
                      <Outlet />
                    </AppErrorBoundary>
                  </StyledMainContainer>
                </PageDragDropProvider>
              </StyledPageContainer>
              {isMobile && <MobileNavigationBar />}
            </AppErrorBoundary>
          </StyledLayout>
          <LayoutCustomizationBar
            gutter={
              isLayoutScaledDown ? LAYOUT_CUSTOMIZATION_VIEWPORT_PADDING : 0
            }
            viewportSize={viewportSize}
          />
        </StyledViewport>
      </FileUploadProvider>
    </>
  );
};
