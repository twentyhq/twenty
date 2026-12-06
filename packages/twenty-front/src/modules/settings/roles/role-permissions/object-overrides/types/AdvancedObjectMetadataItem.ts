import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';

export type AdvancedObjectMetadataItem = Pick<
  EnrichedObjectMetadataItem,
  'id' | 'universalIdentifier'
> & {
  fields: {
    id: string;
    name: string;
    morphRelations?:
      | {
          sourceFieldMetadata: { id: string };
          targetObjectMetadata: { nameSingular: string };
        }[]
      | null;
  }[];
};
