import { metadataFreshnessCheckedVersionState } from '@/metadata-store/states/metadataFreshnessCheckedVersionState';
import { metadataLoadedVersionState } from '@/metadata-store/states/metadataLoadedVersionState';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const isMetadataFreshnessCheckedSelector = createAtomSelector<boolean>({
  key: 'isMetadataFreshnessCheckedSelector',
  get: ({ get }) =>
    get(metadataFreshnessCheckedVersionState) ===
    get(metadataLoadedVersionState),
});
