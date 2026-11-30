import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { type MetadataEntityTypeMap } from '@/metadata-store/types/MetadataEntityTypeMap';

export type MetadataStoreScope = {
  [TMetadataEntityKey in MetadataEntityKey]: {
    metadataEntityKey: TMetadataEntityKey;
    field: Extract<keyof MetadataEntityTypeMap[TMetadataEntityKey], string>;
  };
}[MetadataEntityKey];
