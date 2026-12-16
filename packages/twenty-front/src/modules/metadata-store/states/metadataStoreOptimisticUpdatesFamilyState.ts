import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const metadataStoreOptimisticUpdatesFamilyState = createAtomFamilyState<
  Record<string, Record<string, unknown>>,
  MetadataEntityKey
>({
  key: 'metadataStoreOptimisticUpdatesFamilyState',
  defaultValue: {},
});
