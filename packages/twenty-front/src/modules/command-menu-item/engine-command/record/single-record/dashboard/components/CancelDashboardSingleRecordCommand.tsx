import { HeadlessEngineCommandWrapperEffect } from '@/command-menu-item/engine-command/components/HeadlessEngineCommandWrapperEffect';
import { useHeadlessCommandContextApi } from '@/command-menu-item/engine-command/hooks/useHeadlessCommandContextApi';
import { useResetDraftPageLayoutToPersistedPageLayout } from '@/page-layout/hooks/useResetDraftPageLayoutToPersistedPageLayout';
import { useSetIsPageLayoutInEditMode } from '@/page-layout/hooks/useSetIsPageLayoutInEditMode';
import { getTabListInstanceIdFromPageLayoutId } from '@/page-layout/utils/getTabListInstanceIdFromPageLayoutId';
import { useCloseSidePanelMenu } from '@/side-panel/hooks/useCloseSidePanelMenu';
import { isNonEmptyString } from '@sniptt/guards';
import { type DashboardRecord } from '@/dashboards/types/DashboardRecord';
import { doNotTranslate } from 'twenty-shared/i18n';
import { CustomError } from 'twenty-shared/utils';
import { getWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/utils/getWorkspaceSurfaceScopedComponentInstanceId';

export const CancelDashboardSingleRecordCommand = () => {
  const { selectedRecords, contextStoreInstanceId } =
    useHeadlessCommandContextApi();
  const dashboard: DashboardRecord | undefined = selectedRecords[0];
  const pageLayoutId = dashboard?.pageLayoutId;

  if (!isNonEmptyString(pageLayoutId)) {
    throw new CustomError(
      doNotTranslate(
        'A selected dashboard with a page layout is required to cancel editing.',
      ),
      'DASHBOARD_PAGE_LAYOUT_ID_REQUIRED',
    );
  }

  const tabListInstanceId = getWorkspaceSurfaceScopedComponentInstanceId({
    componentInstanceId: getTabListInstanceIdFromPageLayoutId(pageLayoutId),
    surfaceInstanceId: contextStoreInstanceId,
  });

  const { closeSidePanelMenu } = useCloseSidePanelMenu();

  const { setIsPageLayoutInEditMode } =
    useSetIsPageLayoutInEditMode(pageLayoutId);

  const { resetDraftPageLayoutToPersistedPageLayout } =
    useResetDraftPageLayoutToPersistedPageLayout({
      pageLayoutId,
      tabListInstanceId,
    });

  const handleExecute = () => {
    closeSidePanelMenu();

    resetDraftPageLayoutToPersistedPageLayout();
    setIsPageLayoutInEditMode(false);
  };

  return <HeadlessEngineCommandWrapperEffect execute={handleExecute} />;
};
