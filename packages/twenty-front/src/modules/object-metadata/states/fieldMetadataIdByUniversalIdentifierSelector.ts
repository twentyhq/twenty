import { fieldMetadataItemsSelector } from '@/metadata-store/states/fieldMetadataItemsSelector';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const fieldMetadataIdByUniversalIdentifierSelector = createAtomSelector<
  Map<string, string>
>({
  key: 'fieldMetadataIdByUniversalIdentifierSelector',
  get: ({ get }) =>
    new Map(
      get(fieldMetadataItemsSelector).map(({ id, universalIdentifier }) => [
        universalIdentifier,
        id,
      ]),
    ),
});
