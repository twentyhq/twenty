import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { flatObjectMetadataItemsSelector } from '@/object-metadata/states/flatObjectMetadataItemsSelector';
import { getRecordIndexIdForMainContextStore } from '@/object-record/record-index/utils/getRecordIndexIdForMainContextStore';
import { createAtomComponentSelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentSelector';
import { isDefined } from 'twenty-shared/utils';

export const mainRecordIndexIdComponentSelector = createAtomComponentSelector<
  string | null
>({
  key: 'mainRecordIndexIdComponentSelector',
  componentInstanceContext: ContextStoreComponentInstanceContext,
  get:
    ({ instanceId }) =>
    ({ get }) => {
      const objectMetadataItemId = get(
        contextStoreCurrentObjectMetadataItemIdComponentState,
        { instanceId },
      );
      const objectMetadataItem = get(flatObjectMetadataItemsSelector).find(
        (item) => item.id === objectMetadataItemId,
      );

      if (!isDefined(objectMetadataItem)) {
        return null;
      }

      return getRecordIndexIdForMainContextStore({
        contextStoreInstanceId: instanceId,
        objectNamePlural: objectMetadataItem.namePlural,
        viewId:
          get(contextStoreCurrentViewIdComponentState, { instanceId }) ?? '',
      });
    },
});
