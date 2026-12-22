import { AppErrorBoundary } from '@/error-handler/components/AppErrorBoundary';
import { AppFullScreenErrorFallback } from '@/error-handler/components/AppFullScreenErrorFallback';
import { AppPageErrorFallback } from '@/error-handler/components/AppPageErrorFallback';
import { DefaultLayoutNavigationDrawer } from '@/app/components/DefaultLayoutNavigationDrawer';
import { FileUploadProvider } from '@/file-upload/components/FileUploadProvider';
import { InformationBannerIsImpersonating } from '@/information-banner/components/impersonate/InformationBannerIsImpersonating';
import { KeyboardShortcutMenu } from '@/keyboard-shortcut-menu/components/KeyboardShortcutMenu';
import { LayoutCustomizationBar } from '@/layout-customization/components/LayoutCustomizationBar';
import { LayoutCustomizationMobileBar } from '@/layout-customization/components/LayoutCustomizationMobileBar';
import { LAYOUT_CUSTOMIZATION_VIEWPORT_PADDING } from '@/layout-customization/constants/LayoutCustomizationViewportPadding';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { computeLayoutCustomizationFit } from '@/layout-customization/utils/computeLayoutCustomizationFit';
import { MobileNavigationBar } from '@/navigation/components/MobileNavigationBar';
import { NavigationSections } from '@/navigation-menu-item/common/constants/NavigationSections';
import { NavigationMenuItemDndKitProvider } from '@/navigation-menu-item/display/dnd/providers/NavigationMenuItemDndKitProvider';
import { NodeDimensionEffect } from '@/ui/utilities/dimensions/components/NodeDimensionEffect';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useIsMobile } from 'twenty-ui/utilities';
import { styled } from '@linaria/react';
import { useCallback, useRef } from 'react';
import { isDefined } from 'twenty-shared/utils';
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
    background: ${themeCssVariables.accent.accent9};
  }

  @media print {
    height: auto;
    overflow: visible;

    &,
    &[data-layout-customization] {
      background: ${themeCssVariables.background.primary};
    }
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
    transform: translate(
        var(--layout-customization-offset),
        var(--layout-customization-offset)
      )
      scale(
        var(--layout-customization-scale-x),
        var(--layout-customization-scale-y)
      );
  }

  @media print {
    background: ${themeCssVariables.background.primary};
    height: auto;
    min-height: 100%;
    overflow: visible;

    &[data-layout-customization] {
      border-radius: 0;
      transform: none;
    }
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

  const isLayoutScaledDown = isLayoutCustomizationModeEnabled && !isMobile;

  const handleViewportResize = useCallback(
    ({ width, height }: { width: number; height: number }) => {
      const viewport = viewportRef.current;

      if (!isDefined(viewport)) {
        return;
      }

      const { scaleX, scaleY } = computeLayoutCustomizationFit({
        viewportWidth: width,
        viewportHeight: height,
        padding: LAYOUT_CUSTOMIZATION_VIEWPORT_PADDING,
      });

      viewport.style.setProperty(
        '--layout-customization-offset',
        `${LAYOUT_CUSTOMIZATION_VIEWPORT_PADDING}px`,
      );
      viewport.style.setProperty(
        '--layout-customization-scale-x',
        String(scaleX),
      );
      viewport.style.setProperty(
        '--layout-customization-scale-y',
        String(scaleY),
      );
    },
    [],
  );

  return (
    <>
      <FileUploadProvider>
        <StyledViewport
          ref={viewportRef}
          data-layout-customization={isLayoutScaledDown || undefined}
        >
          <NodeDimensionEffect
            elementRef={viewportRef}
            onDimensionChange={handleViewportResize}
          />
          <StyledLayout
            data-layout-customization={isLayoutScaledDown || undefined}
          >
            <AppErrorBoundary FallbackComponent={AppFullScreenErrorFallback}>
              <InformationBannerIsImpersonating />
              {isMobile && <LayoutCustomizationMobileBar />}
              <StyledPageContainer>
                <NavigationMenuItemDndKitProvider
                  section={NavigationSections.WORKSPACE}
                >
                  <KeyboardShortcutMenu />
                  <DefaultLayoutNavigationDrawer />
                  <StyledMainContainer>
                    <AppErrorBoundary FallbackComponent={AppPageErrorFallback}>
                      <Outlet />
                    </AppErrorBoundary>
                  </StyledMainContainer>
                </NavigationMenuItemDndKitProvider>
              </StyledPageContainer>
              {isMobile && <MobileNavigationBar />}
            </AppErrorBoundary>
          </StyledLayout>
          {!isMobile && <LayoutCustomizationBar />}
        </StyledViewport>
      </FileUploadProvider>
    </>
  );
};
