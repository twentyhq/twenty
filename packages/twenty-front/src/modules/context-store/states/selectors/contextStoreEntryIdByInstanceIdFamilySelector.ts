import { isDefined } from 'twenty-shared/utils';

import { PANE_PAGE_POINTER_NAME_BY_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/PanePagePointerNameByContextStoreInstanceId';
import { panePagePointersSelector } from '@/pane-page/states/selectors/panePagePointersSelector';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

export const contextStoreEntryIdByInstanceIdFamilySelector =
  createAtomFamilySelector<string, string>({
    key: 'contextStoreEntryIdByInstanceIdFamilySelector',
    get:
      (contextStoreInstanceId) =>
      ({ get }) => {
        const panePagePointerName =
          PANE_PAGE_POINTER_NAME_BY_CONTEXT_STORE_INSTANCE_ID.get(
            contextStoreInstanceId,
          );

        if (!isDefined(panePagePointerName)) {
          return contextStoreInstanceId;
        }

        return (
          get(panePagePointersSelector)[panePagePointerName] ??
          contextStoreInstanceId
        );
      },
  });
