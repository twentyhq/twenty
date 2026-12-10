import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const minimalMetadataLoadedVersionState = createAtomState<number>({
  key: 'minimalMetadataLoadedVersionState',
  defaultValue: -1,
});
