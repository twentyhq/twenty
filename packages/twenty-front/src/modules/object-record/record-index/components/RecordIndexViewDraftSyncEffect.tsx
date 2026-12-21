import { useEffect, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useContextStoreObjectMetadataItemOrThrow } from '@/context-store/hooks/useContextStoreObjectMetadataItemOrThrow';
import { useLoadRecordIndexStates } from '@/object-record/record-index/hooks/useLoadRecordIndexStates';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { viewDraftsState } from '@/views/view-draft/states/viewDraftsState';

export const RecordIndexViewDraftSyncEffect = () => {
  const { currentView } = useGetCurrentViewOnly();
  const viewDrafts = useAtomStateValue(viewDraftsState);
  const { objectMetadataItem } = useContextStoreObjectMetadataItemOrThrow();
  const { loadRecordIndexDisplayStates } = useLoadRecordIndexStates();

  const hasDraft = isDefined(currentView) && currentView.id in viewDrafts;

  const [previousView, setPreviousView] = useState(currentView);
  const [hadDraft, setHadDraft] = useState(hasDraft);

  useEffect(() => {
    if (currentView === previousView && hasDraft === hadDraft) {
      return;
    }

    setPreviousView(currentView);
    setHadDraft(hasDraft);

    if (
      !isDefined(currentView) ||
      currentView === previousView ||
      currentView.id !== previousView?.id ||
      (!hasDraft && !hadDraft)
    ) {
      return;
    }

    loadRecordIndexDisplayStates(currentView, objectMetadataItem, {
      shouldClearMissingAggregate: true,
    });
  }, [
    currentView,
    hadDraft,
    hasDraft,
    loadRecordIndexDisplayStates,
    objectMetadataItem,
    previousView,
  ]);

  return null;
};
