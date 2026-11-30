import { styled } from '@linaria/react';
import { Suspense, useContext, useRef } from 'react';

import { isDefined } from 'twenty-shared/utils';

import { LazyFrontComponentRenderer } from '@/front-components/components/LazyFrontComponentRenderer';
import { FrontComponentSkeletonLoader } from '@/front-components/components/FrontComponentSkeletonLoader';
import { usePageLayoutContentContext } from '@/page-layout/contexts/PageLayoutContentContext';
import { PageLayoutWidgetViewportContext } from '@/page-layout/contexts/PageLayoutWidgetViewportContext';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { PageLayoutWidgetNoDataDisplay } from '@/page-layout/widgets/components/PageLayoutWidgetNoDataDisplay';
import { FrontComponentWidgetPreventPageZoomEffect } from '@/page-layout/widgets/front-component/components/FrontComponentWidgetPreventPageZoomEffect';
import { isFullPageWidget } from '@/page-layout/widgets/utils/isFullPageWidget';
import { isWidgetConfigurationOfType } from '@/side-panel/pages/page-layout/utils/isWidgetConfigurationOfType';
import { useLayoutRenderingContext } from '@/ui/layout/contexts/LayoutRenderingContext';
import { useWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/hooks/useWorkspaceSurfaceScopedComponentInstanceId';

const StyledContainer = styled.div<{
  isInEditMode: boolean;
  isSoloLayout: boolean;
}>`
  box-sizing: border-box;
  height: var(--widget-height, 100%);
  overflow: var(
    --widget-scroll-overflow,
    ${({ isSoloLayout }) => (isSoloLayout ? 'visible' : 'auto')}
  );
  pointer-events: ${({ isInEditMode }) => (isInEditMode ? 'none' : 'auto')};
  width: 100%;
`;

type FrontComponentWidgetRendererProps = {
  widget: PageLayoutWidget;
};

export const FrontComponentWidgetRenderer = ({
  widget,
}: FrontComponentWidgetRendererProps) => {
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const { presentation } = usePageLayoutContentContext();
  const fillsViewport = useContext(PageLayoutWidgetViewportContext);
  const { layoutType, targetRecordIdentifier } = useLayoutRenderingContext();
  const containerRef = useRef<HTMLDivElement>(null);
  const frontComponentWidgetInstanceId =
    useWorkspaceSurfaceScopedComponentInstanceId(
      `front-component-widget-${widget.id}`,
    );

  const configuration = widget.configuration;

  if (
    !isDefined(configuration) ||
    !isWidgetConfigurationOfType(configuration, 'FrontComponentConfiguration')
  ) {
    return <PageLayoutWidgetNoDataDisplay />;
  }

  const frontComponentId = configuration.frontComponentId;
  const selectedRecordIds = isDefined(targetRecordIdentifier?.id)
    ? [targetRecordIdentifier.id]
    : undefined;
  const isFullPageFrontComponent = isFullPageWidget({
    pageLayoutType: layoutType,
    presentation,
  });
  const loadingFallback = isFullPageFrontComponent ? null : (
    <FrontComponentSkeletonLoader />
  );
  const shouldPreventPageZoom =
    !isPageLayoutInEditMode && (isFullPageFrontComponent || fillsViewport);

  return (
    <StyledContainer
      ref={containerRef}
      isInEditMode={isPageLayoutInEditMode}
      isSoloLayout={presentation === 'solo'}
    >
      {shouldPreventPageZoom && (
        <FrontComponentWidgetPreventPageZoomEffect
          containerRef={containerRef}
        />
      )}
      <Suspense fallback={loadingFallback}>
        <LazyFrontComponentRenderer
          hostInstanceId={frontComponentWidgetInstanceId}
          frontComponentId={frontComponentId}
          selectedRecordIds={selectedRecordIds}
          objectNameSingular={targetRecordIdentifier?.targetObjectNameSingular}
          loadingFallback={loadingFallback}
          shouldPreventPageZoom={shouldPreventPageZoom}
        />
      </Suspense>
    </StyledContainer>
  );
};
