import { useStore } from 'jotai';
import { useCallback, useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { RecordTableWidgetContext } from '@/object-record/record-table-widget/contexts/RecordTableWidgetContext';
import {
  getViewPersistTarget as getWidgetViewPersistTarget,
  type ViewPersistTarget,
} from '@/object-record/record-table-widget/utils/getViewPersistTarget';
import { useIsViewEditedInLayoutCustomization } from '@/views/view-draft/hooks/useIsViewEditedInLayoutCustomization';
import { viewDraftsState } from '@/views/view-draft/states/viewDraftsState';

export const useGetViewPersistTarget = () => {
  const store = useStore();
  const recordTableWidgetContext = useContext(RecordTableWidgetContext);
  const { isViewEditedInLayoutCustomization } =
    useIsViewEditedInLayoutCustomization();

  const getViewPersistTarget = useCallback(
    (
      viewId: string | undefined,
    ): ViewPersistTarget | { target: 'viewDraft' } => {
      const widgetPersistTarget = getWidgetViewPersistTarget(
        recordTableWidgetContext,
      );

      if (widgetPersistTarget.target !== 'api' || !isDefined(viewId)) {
        return widgetPersistTarget;
      }

      return viewId in store.get(viewDraftsState.atom) ||
        isViewEditedInLayoutCustomization(viewId)
        ? { target: 'viewDraft' }
        : widgetPersistTarget;
    },
    [isViewEditedInLayoutCustomization, recordTableWidgetContext, store],
  );

  return { getViewPersistTarget };
};
