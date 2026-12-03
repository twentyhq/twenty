import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { getRecordIndexIdFromObjectNamePluralAndViewId } from '@/object-record/utils/getRecordIndexIdFromObjectNamePluralAndViewId';
import { mainPanePageInstanceIdSelector } from '@/pane-page/states/selectors/mainPanePageInstanceIdSelector';
import type { useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

export const getRecordIndexId = (
  store: ReturnType<typeof useStore>,
): string | null => {
  const instanceId = store.get(mainPanePageInstanceIdSelector.atom);

  const objectMetadataItemId = store.get(
    contextStoreCurrentObjectMetadataItemIdComponentState.atomFamily({
      instanceId,
    }),
  );

  const viewId = store.get(
    contextStoreCurrentViewIdComponentState.atomFamily({
      instanceId,
    }),
  );

  if (!isDefined(objectMetadataItemId) || !isDefined(viewId)) {
    return null;
  }

  const objectMetadataItems = store.get(objectMetadataItemsSelector.atom);

  const objectMetadataItem = objectMetadataItems.find(
    (item) => item.id === objectMetadataItemId,
  );

  if (!isDefined(objectMetadataItem)) {
    return null;
  }

  return getRecordIndexIdFromObjectNamePluralAndViewId(
    objectMetadataItem.namePlural,
    viewId,
  );
};
