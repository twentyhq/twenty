import { PageLayoutEditModeProvider } from '@/page-layout/components/PageLayoutEditModeProvider';
import { PageLayoutInitializationQueryEffect } from '@/page-layout/components/PageLayoutInitializationQueryEffect';
import { PageLayoutRecordPageCustomizationSessionRegistrationEffect } from '@/page-layout/components/PageLayoutRecordPageCustomizationSessionRegistrationEffect';
import { PageLayoutComponentInstanceContext } from '@/page-layout/states/contexts/PageLayoutComponentInstanceContext';
import { RecordTableWidgetViewDraftsInitializationEffect } from '@/page-layout/widgets/record-table/components/RecordTableWidgetViewDraftsInitializationEffect';
import { getTabListInstanceIdFromPageLayoutAndRecord } from '@/page-layout/utils/getTabListInstanceIdFromPageLayoutAndRecord';
import { PageLayoutSidePanelTargetProvider } from '@/side-panel/pages/page-layout/components/PageLayoutSidePanelTargetProvider';
import { useLayoutRenderingContext } from '@/ui/layout/contexts/LayoutRenderingContext';
import { useWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/hooks/useWorkspaceSurfaceScopedComponentInstanceId';
import { TabListComponentInstanceContext } from '@/ui/layout/tab-list/states/contexts/TabListComponentInstanceContext';
import { type ReactNode } from 'react';
import { PageLayoutType } from '~/generated-metadata/graphql';
import { usePageLayoutSurfaceScopedId } from '@/page-layout/hooks/usePageLayoutSurfaceScopedId';

type PageLayoutRendererProviderProps = {
  pageLayoutId: string;
  children: ReactNode;
};

export const PageLayoutRendererProvider = ({
  children,
  pageLayoutId,
}: PageLayoutRendererProviderProps) => {
  const { targetRecordIdentifier, layoutType } = useLayoutRenderingContext();

  const scopedPageLayoutId =
    useWorkspaceSurfaceScopedComponentInstanceId(pageLayoutId);
  const pageLayoutComponentInstanceId =
    layoutType === PageLayoutType.DASHBOARD ? pageLayoutId : scopedPageLayoutId;
  const surfaceInstanceId = usePageLayoutSurfaceScopedId(pageLayoutId);

  const tabListInstanceId = usePageLayoutSurfaceScopedId(
    getTabListInstanceIdFromPageLayoutAndRecord({
      pageLayoutId,
      layoutType,
      targetRecordIdentifier,
    }),
  );

  return (
    <PageLayoutComponentInstanceContext.Provider
      value={{
        instanceId: pageLayoutComponentInstanceId,
        surfaceInstanceId,
      }}
    >
      <TabListComponentInstanceContext.Provider
        value={{
          instanceId: tabListInstanceId,
        }}
      >
        <PageLayoutSidePanelTargetProvider
          pageLayoutId={pageLayoutComponentInstanceId}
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
