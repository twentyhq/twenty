import { VIEW_CHILD_METADATA_ENTITY_KEYS } from '@/metadata-store/constants/ViewChildMetadataEntityKeys';
import { metadataStoreCompleteScopeValuesFamilySelector } from '@/metadata-store/states/metadataStoreCompleteScopeValuesFamilySelector';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const completeViewIdsSelector = createAtomSelector<string[]>({
  key: 'completeViewIdsSelector',
  get: ({ get }) => {
    const completeViewIdsByChildKey = VIEW_CHILD_METADATA_ENTITY_KEYS.map(
      (metadataEntityKey) =>
        get(metadataStoreCompleteScopeValuesFamilySelector, {
          metadataEntityKey,
          field: 'viewId',
        }),
    );

    const [firstCompleteViewIds = [], ...otherCompleteViewIds] =
      completeViewIdsByChildKey;

    return firstCompleteViewIds.filter((viewId) =>
      otherCompleteViewIds.every((completeViewIds) =>
        completeViewIds.includes(viewId),
      ),
    );
  },
});
