import { panePagePointersSelector } from '@/pane-page/states/selectors/panePagePointersSelector';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

export const contextStoreEntryIdByInstanceIdFamilySelector =
  createAtomFamilySelector<string, string>({
    key: 'contextStoreEntryIdByInstanceIdFamilySelector',
    get:
      (contextStoreInstanceId) =>
      ({ get }) => {
        const panePagePointers: Record<string, string | null | undefined> = get(
          panePagePointersSelector,
        );

        return (
          panePagePointers[contextStoreInstanceId] ?? contextStoreInstanceId
        );
      },
  });
