import { useStore } from 'jotai';
import { useEffect } from 'react';

import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { INBOX_VIEW_FALLBACK_ORDER_BY } from '@/inbox/constants/InboxViewFallbackOrderBy';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { recordIndexFallbackOrderByComponentState } from '@/object-record/record-index/states/recordIndexFallbackOrderByComponentState';
import { getRecordIndexIdForMainContextStore } from '@/object-record/record-index/utils/getRecordIndexIdForMainContextStore';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { viewsSelector } from '@/views/states/selectors/viewsSelector';

type InboxViewFallbackOrderEffectProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
};

// Set for every view up front, so the first query of a view is already ordered
export const InboxViewFallbackOrderEffect = ({
  objectMetadataItem,
}: InboxViewFallbackOrderEffectProps) => {
  const store = useStore();
  const views = useAtomStateValue(viewsSelector);

  useEffect(() => {
    const inboxViews = views.filter(
      (view) => view.objectMetadataId === objectMetadataItem.id,
    );

    for (const inboxView of inboxViews) {
      for (const contextStoreInstanceId of [
        MAIN_CONTEXT_STORE_INSTANCE_ID,
        SPLIT_VIEW_SECOND_PANE_INSTANCE_ID,
      ]) {
        const instanceId = getRecordIndexIdForMainContextStore({
          objectNamePlural: objectMetadataItem.namePlural,
          viewId: inboxView.id,
          contextStoreInstanceId,
        });
        store.set(
          recordIndexFallbackOrderByComponentState.atomFamily({ instanceId }),
          INBOX_VIEW_FALLBACK_ORDER_BY,
        );
      }
    }
  }, [objectMetadataItem.id, objectMetadataItem.namePlural, store, views]);

  return null;
};
