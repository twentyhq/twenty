import { useStore } from 'jotai';
import { useEffect, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { syncRecordIndexStatesWithSavedView } from '@/object-record/record-index/utils/syncRecordIndexStatesWithSavedView';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';

export const RecordIndexSavedViewSyncEffect = () => {
  const store = useStore();
  const { recordIndexId } = useRecordIndexContextOrThrow();
  const { currentView } = useGetCurrentViewOnly();

  const [previousSavedView, setPreviousSavedView] = useState(currentView);

  useEffect(() => {
    if (currentView === previousSavedView) {
      return;
    }

    setPreviousSavedView(currentView);

    if (
      !isDefined(currentView) ||
      !isDefined(previousSavedView) ||
      previousSavedView.id !== currentView.id
    ) {
      return;
    }

    syncRecordIndexStatesWithSavedView({
      store,
      recordIndexId,
      previousSavedView,
      savedView: currentView,
    });
  }, [currentView, previousSavedView, recordIndexId, store]);

  return null;
};
