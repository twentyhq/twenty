import { fieldMetadataItemsSelector } from '@/metadata-store/states/fieldMetadataItemsSelector';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const fieldUniversalIdentifierByIdSelector = createAtomSelector<
  Map<string, string>
>({
  key: 'fieldUniversalIdentifierByIdSelector',
  get: ({ get }) =>
    new Map(
      get(fieldMetadataItemsSelector).map(({ id, universalIdentifier }) => [
        id,
        universalIdentifier,
      ]),
    ),
});
