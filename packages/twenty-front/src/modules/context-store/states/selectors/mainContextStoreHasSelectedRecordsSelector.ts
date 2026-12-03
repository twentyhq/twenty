import { contextStoreNumberOfSelectedRecordsComponentState } from '@/context-store/states/contextStoreNumberOfSelectedRecordsComponentState';
import { panePagePointersSelector } from '@/pane-page/states/selectors/panePagePointersSelector';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const mainContextStoreHasSelectedRecordsSelector =
  createAtomSelector<boolean>({
    key: 'mainContextStoreHasSelectedRecordsSelector',
    get: ({ get }) => {
      const numberOfSelectedRecords = get(
        contextStoreNumberOfSelectedRecordsComponentState,
        { instanceId: get(panePagePointersSelector).main },
      );

      return numberOfSelectedRecords > 0;
    },
  });
