import { fastDeepEqual, isNonEmptyArray } from 'twenty-shared/utils';

import { allowRequestsToTwentyIconsState } from '@/client-config/states/allowRequestsToTwentyIcons';
import { recordStoreIdentifierFamilySelector } from '@/object-record/record-store/states/selectors/recordStoreIdentifierFamilySelector';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { getPreviousSecondPaneRecordEntries } from '@/pane-page/utils/getPreviousSecondPaneRecordEntries';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const secondPaneRecordBreadcrumbsSelector = createAtomSelector({
  key: 'secondPaneRecordBreadcrumbsSelector',
  get: ({ get }) => {
    const previousRecordEntries = getPreviousSecondPaneRecordEntries(
      get(panePageHistoryState),
    );

    if (!isNonEmptyArray(previousRecordEntries)) {
      return [];
    }

    const allowRequestsToTwentyIcons = get(allowRequestsToTwentyIconsState);

    return previousRecordEntries.map(
      ({ recordId, href, historyOffsetFromCurrentEntry }) => ({
        href,
        historyOffsetFromCurrentEntry,
        recordName: get(recordStoreIdentifierFamilySelector, {
          recordId,
          allowRequestsToTwentyIcons,
        })?.name,
      }),
    );
  },
  areEqual: fastDeepEqual,
});
