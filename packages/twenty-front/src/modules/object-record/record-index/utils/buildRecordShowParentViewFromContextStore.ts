import { type Store } from 'jotai/vanilla/store';
import { isDefined } from 'twenty-shared/utils';

import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { contextStoreEntryIdByInstanceIdFamilyState } from '@/context-store/states/contextStoreEntryIdByInstanceIdFamilyState';
import { type ContextStoreRecordShowParentView } from '@/context-store/types/ContextStoreRecordShowParentView';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { buildRecordShowParentView } from '@/object-record/record-index/utils/buildRecordShowParentView';
import { getPanePageRecordIndexId } from '@/object-record/record-index/utils/getPanePageRecordIndexId';

export const buildRecordShowParentViewFromContextStore = ({
  store,
  contextStoreInstanceId,
  objectMetadataItem,
}: {
  store: Store;
  contextStoreInstanceId: string;
  objectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'id' | 'nameSingular' | 'namePlural'
  >;
}): ContextStoreRecordShowParentView | undefined => {
  const currentViewId = store.get(
    contextStoreCurrentViewIdComponentState.atomFamily({
      instanceId: contextStoreInstanceId,
    }),
  );
  const currentObjectMetadataItemId = store.get(
    contextStoreCurrentObjectMetadataItemIdComponentState.atomFamily({
      instanceId: contextStoreInstanceId,
    }),
  );

  if (
    !isDefined(currentViewId) ||
    currentObjectMetadataItemId !== objectMetadataItem.id
  ) {
    return undefined;
  }

  return buildRecordShowParentView({
    store,
    recordIndexId: getPanePageRecordIndexId({
      objectNamePlural: objectMetadataItem.namePlural,
      viewId: currentViewId,
      panePageId: store.get(
        contextStoreEntryIdByInstanceIdFamilyState.atomFamily(
          contextStoreInstanceId,
        ),
      ),
    }),
    objectMetadataItem,
    currentViewId,
  });
};
