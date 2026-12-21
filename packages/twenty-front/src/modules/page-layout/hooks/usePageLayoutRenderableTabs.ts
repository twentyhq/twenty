import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { useCurrentPageLayoutOrThrow } from '@/page-layout/hooks/useCurrentPageLayoutOrThrow';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { useIsPageLayoutWidgetReadable } from '@/page-layout/hooks/useIsPageLayoutWidgetReadable';
import { useWidgetVisibilityContext } from '@/page-layout/hooks/useWidgetVisibilityContext';
import { useWidgetVisibilityFields } from '@/page-layout/hooks/useWidgetVisibilityFields';
import { getIsFirstTabPinned } from '@/page-layout/utils/getIsFirstTabPinned';
import { getTabsByDisplayMode } from '@/page-layout/utils/getTabsByDisplayMode';
import { getTabsRenderableForTargetObject } from '@/page-layout/utils/getTabsRenderableForTargetObject';
import { getTabsWithVisibleWidgets } from '@/page-layout/utils/getTabsWithVisibleWidgets';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { isPaneNarrowFamilySelector } from '@/pane-page/states/selectors/isPaneNarrowFamilySelector';
import { isSplitViewOpenSelector } from '@/pane-page/states/selectors/isSplitViewOpenSelector';
import { useLayoutRenderingContext } from '@/ui/layout/contexts/LayoutRenderingContext';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useIsMobile } from 'twenty-ui/utilities';

export const usePageLayoutRenderableTabs = () => {
  const isMobile = useIsMobile();
  const { targetRecordIdentifier } = useLayoutRenderingContext();
  const isInSidePanel = useWorkspaceSurface().type === 'side-panel';
  const pane = useContext(PaneContext);
  const isSplitViewOpen = useAtomStateValue(isSplitViewOpenSelector);
  const isPaneNarrow = useAtomFamilySelectorValue(
    isPaneNarrowFamilySelector,
    pane?.panePosition ?? 'first',
  );
  const { currentPageLayout } = useCurrentPageLayoutOrThrow();
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const { objectMetadataItems } = useObjectMetadataItems();
  const widgetVisibilityContext = useWidgetVisibilityContext();
  const widgetVisibilityFields = useWidgetVisibilityFields();
  const isWidgetReadable = useIsPageLayoutWidgetReadable();

  const targetObjectMetadataItem = isDefined(targetRecordIdentifier)
    ? objectMetadataItems.find(
        (item) =>
          item.nameSingular === targetRecordIdentifier.targetObjectNameSingular,
      )
    : undefined;

  const tabsWithReadableWidgets = currentPageLayout.tabs.map((tab) => ({
    ...tab,
    widgets: tab.widgets.filter(isWidgetReadable),
  }));

  const tabsWithVisibleWidgets = getTabsWithVisibleWidgets({
    tabs: tabsWithReadableWidgets,
    isEditMode: isPageLayoutInEditMode,
    context: widgetVisibilityContext,
    fields: widgetVisibilityFields,
  });

  // Edit mode keeps every tab visible so unsupported widgets can still be removed.
  const renderableTabs = isPageLayoutInEditMode
    ? tabsWithVisibleWidgets
    : getTabsRenderableForTargetObject({
        tabs: tabsWithVisibleWidgets,
        targetObjectFields: targetObjectMetadataItem?.fields,
      });

  const { tabsToRenderInTabList, pinnedLeftTab } = getTabsByDisplayMode({
    tabs: renderableTabs,
    pageLayoutType: currentPageLayout.type,
    isMobile,
    isInSidePanel,
    isInNarrowPane: isDefined(pane) && isSplitViewOpen && isPaneNarrow,
    isFirstTabPinned: getIsFirstTabPinned(currentPageLayout),
  });

  return {
    tabsToRenderInTabList,
    pinnedLeftTab,
  };
};
