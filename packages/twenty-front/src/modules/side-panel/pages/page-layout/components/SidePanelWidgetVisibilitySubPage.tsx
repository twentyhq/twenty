import { useUpdatePageLayoutTab } from '@/page-layout/hooks/useUpdatePageLayoutTab';
import { useUpdatePageLayoutWidget } from '@/page-layout/hooks/useUpdatePageLayoutWidget';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { pageLayoutTabSettingsOpenTabIdComponentState } from '@/page-layout/states/pageLayoutTabSettingsOpenTabIdComponentState';
import { WidgetVisibilitySettings } from '@/side-panel/pages/page-layout/components/WidgetVisibilitySettings';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { useWidgetInEditMode } from '@/side-panel/pages/page-layout/hooks/useWidgetInEditMode';
import { getWidgetConditionalAvailabilityUpdate } from '@/side-panel/pages/page-layout/utils/getWidgetConditionalAvailabilityUpdate';
import { sidePanelPageInfoSelector } from '@/side-panel/states/sidePanelPageInfoSelector';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { SidePanelPages } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

export const SidePanelWidgetVisibilitySubPage = () => {
  const { pageLayoutId } = usePageLayoutSidePanelTarget();
  const sidePanelPageInfo = useAtomStateValue(sidePanelPageInfoSelector);
  const pageLayoutDraft = useAtomComponentStateValue(
    pageLayoutDraftComponentState,
    pageLayoutId,
  );
  const pageLayoutTabSettingsOpenTabId = useAtomComponentStateValue(
    pageLayoutTabSettingsOpenTabIdComponentState,
    pageLayoutId,
  );
  const { widgetInEditMode } = useWidgetInEditMode(pageLayoutId);
  const { updatePageLayoutTab } = useUpdatePageLayoutTab(pageLayoutId);
  const { updatePageLayoutWidget } = useUpdatePageLayoutWidget(pageLayoutId);

  if (sidePanelPageInfo.page === SidePanelPages.PageLayoutTabSettings) {
    const openTab = pageLayoutDraft.tabs.find(
      (tab) => tab.id === pageLayoutTabSettingsOpenTabId,
    );

    if (!isDefined(openTab)) {
      return null;
    }

    return (
      <WidgetVisibilitySettings
        pageLayoutId={pageLayoutId}
        target={openTab}
        onConditionalAvailabilityUpdate={(conditionalAvailability) =>
          updatePageLayoutTab(openTab.id, { conditionalAvailability })
        }
      />
    );
  }

  if (!isDefined(widgetInEditMode)) {
    return null;
  }

  return (
    <WidgetVisibilitySettings
      pageLayoutId={pageLayoutId}
      target={widgetInEditMode}
      onConditionalAvailabilityUpdate={(conditionalAvailability) =>
        updatePageLayoutWidget(
          widgetInEditMode.id,
          getWidgetConditionalAvailabilityUpdate({ conditionalAvailability }),
        )
      }
    />
  );
};
