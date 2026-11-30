import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';

export type MetadataRelationLoading = Partial<
  Record<string, Partial<Record<MetadataEntityKey, boolean>>>
>;
