import { minimalMetadataLoadedVersionState } from '@/metadata-store/states/minimalMetadataLoadedVersionState';
import { metadataLoadedVersionState } from '@/metadata-store/states/metadataLoadedVersionState';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const isMinimalMetadataLoadedSelector = createAtomSelector<boolean>({
  key: 'isMinimalMetadataLoadedSelector',
  get: ({ get }) =>
    get(minimalMetadataLoadedVersionState) === get(metadataLoadedVersionState),
});
