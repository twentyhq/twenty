import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { type FlatView } from '@/metadata-store/types/FlatView';
import { areMetadataItemRelationsFullyLoaded } from '@/metadata-store/utils/areMetadataItemRelationsFullyLoaded';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { recordTableWidgetViewDraftComponentState } from '@/page-layout/states/recordTableWidgetViewDraftComponentState';
import { recordTableWidgetViewPersistedComponentState } from '@/page-layout/states/recordTableWidgetViewPersistedComponentState';
import { buildMissingRecordTableWidgetViewDraftSnapshots } from '@/page-layout/widgets/record-table/utils/buildMissingRecordTableWidgetViewDraftSnapshots';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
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
  const flatViews = useAtomFamilyStateValue(metadataStoreState, 'views')
    .current as FlatView[];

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
          flatViews.some(
            (flatView) =>
              flatView.id === view.id &&
              areMetadataItemRelationsFullyLoaded({
                metadataEntityKey: 'views',
                item: flatView,
                getMetadataStoreEntry: (metadataEntityKey) =>
                  store.get(metadataStoreState.atomFamily(metadataEntityKey)),
              }),
          ),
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
    flatViews,
    recordTableWidgetViewDraftState,
    recordTableWidgetViewPersistedState,
    store,
  ]);
};
