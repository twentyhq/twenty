import { SidePanelPageLayoutTabSettingsContent } from '@/side-panel/pages/page-layout/components/SidePanelPageLayoutTabSettingsContent';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';

export const SidePanelPageLayoutTabSettings = () => {
  const { pageLayoutId, tabListInstanceId, targetRecordIdentifier } =
    usePageLayoutSidePanelTarget();

  return (
    <SidePanelPageLayoutTabSettingsContent
      pageLayoutId={pageLayoutId}
      tabListInstanceId={tabListInstanceId}
      recordId={targetRecordIdentifier.id}
    />
  );
};
