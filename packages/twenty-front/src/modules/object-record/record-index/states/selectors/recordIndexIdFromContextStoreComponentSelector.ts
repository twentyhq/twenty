import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { contextStoreEntryIdByInstanceIdFamilyState } from '@/context-store/states/contextStoreEntryIdByInstanceIdFamilyState';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { getPanePageRecordIndexId } from '@/object-record/record-index/utils/getPanePageRecordIndexId';
import { createAtomComponentSelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentSelector';

export const recordIndexIdFromContextStoreComponentSelector =
  createAtomComponentSelector<string>({
    key: 'recordIndexIdFromContextStoreComponentSelector',
    componentInstanceContext: ContextStoreComponentInstanceContext,
    get:
      ({ instanceId }) =>
      ({ get }) => {
        const currentObjectMetadataItemId = get(
          contextStoreCurrentObjectMetadataItemIdComponentState,
          { instanceId },
        );

        const objectMetadataItem = get(objectMetadataItemsSelector).find(
          (objectMetadataItemToFind) =>
            objectMetadataItemToFind.id === currentObjectMetadataItemId,
        );

        return getPanePageRecordIndexId({
          objectNamePlural: objectMetadataItem?.namePlural ?? '',
          viewId:
            get(contextStoreCurrentViewIdComponentState, { instanceId }) ?? '',
          panePageId: get(
            contextStoreEntryIdByInstanceIdFamilyState,
            instanceId,
          ),
        });
      },
  });
