import { LAZY_LOADED_METADATA_RELATIONS } from '@/metadata-store/constants/LazyLoadedMetadataRelations';
import { useMetadataStoreRelationLoading } from '@/metadata-store/hooks/useMetadataStoreRelationLoading';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { recordTableWidgetViewDraftComponentState } from '@/page-layout/states/recordTableWidgetViewDraftComponentState';
import { recordTableWidgetViewPersistedComponentState } from '@/page-layout/states/recordTableWidgetViewPersistedComponentState';
import { getWidgetViewObjectMetadataIds } from '@/page-layout/utils/getWidgetViewObjectMetadataIds';
import { buildMissingRecordTableWidgetViewDraftSnapshots } from '@/page-layout/widgets/record-table/utils/buildMissingRecordTableWidgetViewDraftSnapshots';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useEnsureObjectViewsLoaded } from '@/views/hooks/useEnsureObjectViewsLoaded';
import { viewsSelector } from '@/views/states/selectors/viewsSelector';
import { useStore } from 'jotai';
import { useEffect } from 'react';

// The draft is every widget view setting's write target, so it must exist before any runs, including in the side
// panel, which mounts outside this layout tree and can't seed it.
export const useInitializeRecordTableWidgetViewDrafts = () => {
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();

  const pageLayoutDraft = useAtomComponentStateValue(
    pageLayoutDraftComponentState,
  );

  const views = useAtomStateValue(viewsSelector);
  const { areRelationsLoaded: areObjectRelationsLoaded } =
    useMetadataStoreRelationLoading('objectMetadataItems');

  useEnsureObjectViewsLoaded(
    getWidgetViewObjectMetadataIds({
      widgets: isPageLayoutInEditMode
        ? pageLayoutDraft.tabs.flatMap((tab) => tab.widgets)
        : [],
      views,
    }),
  );

  const recordTableWidgetViewDraftState = useAtomComponentStateCallbackState(
    recordTableWidgetViewDraftComponentState,
  );

  const recordTableWidgetViewPersistedState =
    useAtomComponentStateCallbackState(
      recordTableWidgetViewPersistedComponentState,
    );

  const store = useStore();

  useEffect(() => {
    if (!isPageLayoutInEditMode) {
      return;
    }

    const missingSnapshotsByWidgetId =
      buildMissingRecordTableWidgetViewDraftSnapshots({
        widgets: pageLayoutDraft.tabs.flatMap((tab) => tab.widgets),
        existingSnapshotsByWidgetId: store.get(recordTableWidgetViewDraftState),
        views: views.filter((view) =>
          areObjectRelationsLoaded({
            id: view.objectMetadataId,
            relations: LAZY_LOADED_METADATA_RELATIONS.objectMetadataItems,
          }),
        ),
      });

    if (Object.keys(missingSnapshotsByWidgetId).length === 0) {
      return;
    }

    // Entries added elsewhere meanwhile win over the fresh snapshots.
    store.set(recordTableWidgetViewDraftState, (previousSnapshots) => ({
      ...missingSnapshotsByWidgetId,
      ...previousSnapshots,
    }));
    store.set(recordTableWidgetViewPersistedState, (previousSnapshots) => ({
      ...missingSnapshotsByWidgetId,
      ...previousSnapshots,
    }));
  }, [
    isPageLayoutInEditMode,
    pageLayoutDraft,
    views,
    areObjectRelationsLoaded,
    recordTableWidgetViewDraftState,
    recordTableWidgetViewPersistedState,
    store,
  ]);
};
