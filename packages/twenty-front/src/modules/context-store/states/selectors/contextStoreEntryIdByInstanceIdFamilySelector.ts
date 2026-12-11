import { contextStoreEntryIdByInstanceIdFamilyState } from '@/context-store/states/contextStoreEntryIdByInstanceIdFamilyState';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

export const contextStoreEntryIdByInstanceIdFamilySelector =
  createAtomFamilySelector<string, string>({
    key: 'contextStoreEntryIdByInstanceIdFamilySelector',
    get:
      (contextStoreInstanceId) =>
      ({ get }) =>
        get(
          contextStoreEntryIdByInstanceIdFamilyState,
          contextStoreInstanceId,
        ) ?? contextStoreInstanceId,
  });
