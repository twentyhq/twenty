import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const staleMetadataEntitiesLoadCountState = createAtomState<number>({
  key: 'staleMetadataEntitiesLoadCountState',
  defaultValue: 0,
});
