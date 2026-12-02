import { useCallback, useContext } from 'react';

import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { pageLayoutEditingWidgetTabListIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetTabListIdComponentState';
import { PageLayoutSidePanelTargetContext } from '@/side-panel/pages/page-layout/contexts/PageLayoutSidePanelTargetContext';
import { TabListComponentInstanceContext } from '@/ui/layout/tab-list/states/contexts/TabListComponentInstanceContext';
import { useAvailableComponentInstanceId } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceId';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';

export const useSelectPageLayoutWidgetForEditing = (pageLayoutId?: string) => {
  const renderedTabListId = useAvailableComponentInstanceId(
    TabListComponentInstanceContext,
  );
  const targetTabListId = useContext(
    PageLayoutSidePanelTargetContext,
  )?.tabListInstanceId;
  const tabListInstanceId = targetTabListId ?? renderedTabListId;
  const setPageLayoutEditingWidgetTabListId = useSetAtomComponentState(
    pageLayoutEditingWidgetTabListIdComponentState,
    pageLayoutId,
  );
  const setPageLayoutEditingWidgetId = useSetAtomComponentState(
    pageLayoutEditingWidgetIdComponentState,
    pageLayoutId,
  );

  return useCallback(
    (widgetId: string) => {
      setPageLayoutEditingWidgetTabListId(tabListInstanceId ?? null);
      setPageLayoutEditingWidgetId(widgetId);
    },
    [
      setPageLayoutEditingWidgetTabListId,
      setPageLayoutEditingWidgetId,
      tabListInstanceId,
    ],
  );
};
