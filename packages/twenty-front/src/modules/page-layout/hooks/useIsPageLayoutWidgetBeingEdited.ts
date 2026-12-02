import { isDefined } from 'twenty-shared/utils';

import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { pageLayoutEditingWidgetTabListIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetTabListIdComponentState';
import { TabListComponentInstanceContext } from '@/ui/layout/tab-list/states/contexts/TabListComponentInstanceContext';
import { useAvailableComponentInstanceId } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceId';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';

export const useIsPageLayoutWidgetBeingEdited = (widgetId: string) => {
  const tabListInstanceId = useAvailableComponentInstanceId(
    TabListComponentInstanceContext,
  );
  const pageLayoutEditingWidgetId = useAtomComponentStateValue(
    pageLayoutEditingWidgetIdComponentState,
  );
  const pageLayoutEditingWidgetTabListId = useAtomComponentStateValue(
    pageLayoutEditingWidgetTabListIdComponentState,
  );

  return (
    pageLayoutEditingWidgetId === widgetId &&
    (!isDefined(pageLayoutEditingWidgetTabListId) ||
      pageLayoutEditingWidgetTabListId === tabListInstanceId)
  );
};
