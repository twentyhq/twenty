import { type Store } from 'jotai/vanilla/store';
import { isDefined } from 'twenty-shared/utils';

import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { contextStoreIsSingleViewComponentState } from '@/context-store/states/contextStoreIsSingleViewComponentState';
import { type ContextStoreRecordShowParentView } from '@/context-store/types/ContextStoreRecordShowParentView';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { buildRecordShowParentView } from '@/object-record/record-index/utils/buildRecordShowParentView';
import { recordIndexIdFromContextStoreComponentSelector } from '@/object-record/record-index/states/selectors/recordIndexIdFromContextStoreComponentSelector';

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
    recordIndexId: store.get(
      recordIndexIdFromContextStoreComponentSelector.selectorFamily({
        instanceId: contextStoreInstanceId,
      }),
    ),
    objectMetadataItem,
    currentViewId,
    isSingleView: store.get(
      contextStoreIsSingleViewComponentState.atomFamily({
        instanceId: contextStoreInstanceId,
      }),
    ),
  });
};
