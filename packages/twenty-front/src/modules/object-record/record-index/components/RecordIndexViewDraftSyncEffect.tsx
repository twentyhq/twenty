import { useEffect, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useContextStoreObjectMetadataItemOrThrow } from '@/context-store/hooks/useContextStoreObjectMetadataItemOrThrow';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useLoadRecordIndexStates } from '@/object-record/record-index/hooks/useLoadRecordIndexStates';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { viewFiltersAndSortsToRestoreState } from '@/views/view-draft/states/viewFiltersAndSortsToRestoreState';
import { viewDraftsState } from '@/views/view-draft/states/viewDraftsState';

export const RecordIndexViewDraftSyncEffect = () => {
  const { currentView } = useGetCurrentViewOnly();
  const viewDrafts = useAtomStateValue(viewDraftsState);
  const { objectMetadataItem } = useContextStoreObjectMetadataItemOrThrow();
  const { loadRecordIndexStates, loadRecordIndexDisplayStates } =
    useLoadRecordIndexStates();

  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );

  const [viewFiltersAndSortsToRestore, setViewFiltersAndSortsToRestore] =
    useAtomState(viewFiltersAndSortsToRestoreState);

  const isEdited =
    isDefined(currentView) &&
    (currentView.id in viewDrafts || isLayoutCustomizationModeEnabled);

  const [previousView, setPreviousView] = useState(currentView);
  const [wasEdited, setWasEdited] = useState(isEdited);

  useEffect(() => {
    if (currentView === previousView && isEdited === wasEdited) {
      return;
    }

    setPreviousView(currentView);
    setWasEdited(isEdited);

    if (
      !isDefined(currentView) ||
      currentView === previousView ||
      currentView.id !== previousView?.id ||
      (!isEdited && !wasEdited)
    ) {
      return;
    }

    loadRecordIndexDisplayStates(currentView, objectMetadataItem, {
      shouldClearMissingAggregate: true,
    });
  }, [
    currentView,
    isEdited,
    loadRecordIndexDisplayStates,
    objectMetadataItem,
    previousView,
    wasEdited,
  ]);

  // Runs after RecordIndexSavedViewSyncEffect, which resets the bar once the draft is gone
  useEffect(() => {
    if (
      !isDefined(currentView) ||
      viewFiltersAndSortsToRestore?.viewId !== currentView.id
    ) {
      return;
    }

    setViewFiltersAndSortsToRestore(null);
    loadRecordIndexStates(
      { ...currentView, ...viewFiltersAndSortsToRestore.filtersAndSorts },
      objectMetadataItem,
      { shouldClearMissingAggregate: true },
    );
  }, [
    currentView,
    loadRecordIndexStates,
    objectMetadataItem,
    setViewFiltersAndSortsToRestore,
    viewFiltersAndSortsToRestore,
  ]);

  return null;
};
