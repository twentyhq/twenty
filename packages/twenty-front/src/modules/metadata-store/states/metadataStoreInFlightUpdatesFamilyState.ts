import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const metadataStoreInFlightUpdatesFamilyState = createAtomFamilyState<
  Record<string, number>,
  MetadataEntityKey
>({
  key: 'metadataStoreInFlightUpdatesFamilyState',
  defaultValue: {},
});
