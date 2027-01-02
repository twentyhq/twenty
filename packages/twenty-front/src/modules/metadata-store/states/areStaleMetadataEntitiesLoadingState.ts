import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const areStaleMetadataEntitiesLoadingState = createAtomState<boolean>({
  key: 'areStaleMetadataEntitiesLoadingState',
  defaultValue: false,
});
