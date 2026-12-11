import { contextStoreEntryIdByInstanceIdFamilyState } from '@/context-store/states/contextStoreEntryIdByInstanceIdFamilyState';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { getRecordIndexFocusId } from '@/object-record/record-index/utils/getRecordIndexFocusId';
import { createAtomComponentSelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentSelector';

export const recordIndexFocusIdComponentSelector =
  createAtomComponentSelector<string>({
    key: 'recordIndexFocusIdComponentSelector',
    componentInstanceContext: ContextStoreComponentInstanceContext,
    get:
      ({ instanceId }) =>
      ({ get }) =>
        getRecordIndexFocusId({
          panePageId: get(
            contextStoreEntryIdByInstanceIdFamilyState,
            instanceId,
          ),
        }),
  });
