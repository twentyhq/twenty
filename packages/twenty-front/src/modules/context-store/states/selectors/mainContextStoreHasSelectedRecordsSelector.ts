import { contextStoreNumberOfSelectedRecordsComponentState } from '@/context-store/states/contextStoreNumberOfSelectedRecordsComponentState';
import { mainPanePageInstanceIdSelector } from '@/pane-page/states/selectors/mainPanePageInstanceIdSelector';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const mainContextStoreHasSelectedRecordsSelector =
  createAtomSelector<boolean>({
    key: 'mainContextStoreHasSelectedRecordsSelector',
    get: ({ get }) => {
      const numberOfSelectedRecords = get(
        contextStoreNumberOfSelectedRecordsComponentState,
        { instanceId: get(mainPanePageInstanceIdSelector) },
      );

      return numberOfSelectedRecords > 0;
    },
  });
