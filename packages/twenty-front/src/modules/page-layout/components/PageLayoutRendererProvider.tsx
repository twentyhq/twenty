import { PageLayoutEditModeProvider } from '@/page-layout/components/PageLayoutEditModeProvider';
import { PageLayoutInitializationQueryEffect } from '@/page-layout/components/PageLayoutInitializationQueryEffect';
import { PageLayoutRecordPageCustomizationSessionRegistrationEffect } from '@/page-layout/components/PageLayoutRecordPageCustomizationSessionRegistrationEffect';
import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { RecordTableWidgetViewDraftsInitializationEffect } from '@/page-layout/widgets/record-table/components/RecordTableWidgetViewDraftsInitializationEffect';
import { getPageLayoutRendererInstanceIds } from '@/page-layout/utils/getPageLayoutRendererInstanceIds';
import { PageLayoutSidePanelTargetProvider } from '@/side-panel/pages/page-layout/components/PageLayoutSidePanelTargetProvider';
import { useLayoutRenderingContext } from '@/ui/layout/contexts/LayoutRenderingContext';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { TabListComponentInstanceContext } from '@/ui/layout/tab-list/states/contexts/TabListComponentInstanceContext';
import { type ReactNode } from 'react';

type PageLayoutRendererProviderProps = {
  pageLayoutId: string;
  children: ReactNode;
};

export const PageLayoutRendererProvider = ({
  children,
  pageLayoutId,
}: PageLayoutRendererProviderProps) => {
  const { targetRecordIdentifier, layoutType } = useLayoutRenderingContext();

  const surface = useWorkspaceSurface();
  const { pageLayoutInstanceId, surfaceInstanceId, tabListInstanceId } =
    getPageLayoutRendererInstanceIds({
      pageLayoutId,
      layoutType,
      targetRecordIdentifier,
      surface,
    });

  return (
    <PageLayoutComponentInstanceContext.Provider
      value={{
        instanceId: pageLayoutInstanceId,
        surfaceInstanceId,
      }}
    >
      <TabListComponentInstanceContext.Provider
        value={{
          instanceId: tabListInstanceId,
        }}
      >
        <PageLayoutSidePanelTargetProvider
          pageLayoutId={pageLayoutInstanceId}
          targetRecordIdentifier={targetRecordIdentifier}
          tabListInstanceId={tabListInstanceId}
        >
          <PageLayoutEditModeProvider
            layoutType={layoutType}
            pageLayoutId={pageLayoutId}
          >
            <PageLayoutInitializationQueryEffect pageLayoutId={pageLayoutId} />
            <PageLayoutRecordPageCustomizationSessionRegistrationEffect />
            <RecordTableWidgetViewDraftsInitializationEffect />
            {children}
          </PageLayoutEditModeProvider>
        </PageLayoutSidePanelTargetProvider>
      </TabListComponentInstanceContext.Provider>
    </PageLayoutComponentInstanceContext.Provider>
  );
};
