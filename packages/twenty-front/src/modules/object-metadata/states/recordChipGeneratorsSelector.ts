import { allowRequestsToTwentyIconsState } from '@/client-config/states/allowRequestsToTwentyIcons';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { getRecordChipGenerators } from '@/object-record/utils/getRecordChipGenerators';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const recordChipGeneratorsSelector = createAtomSelector({
  key: 'recordChipGeneratorsSelector',
  get: ({ get }) =>
    getRecordChipGenerators(
      get(objectMetadataItemsSelector),
      get(allowRequestsToTwentyIconsState),
    ),
});
