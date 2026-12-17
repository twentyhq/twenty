import {
  type FieldMetadataItem,
  type FieldMetadataItemOption,
} from '@/object-metadata/types/FieldMetadataItem';
import { type FieldMetadataItemRelation } from '@/object-metadata/types/FieldMetadataItemRelation';

export type OrderByObjectMetadataItem = {
  id: string;
  fields: (Pick<FieldMetadataItem, 'name' | 'type'> & {
    options?: Pick<FieldMetadataItemOption, 'value' | 'position'>[] | null;
    relation?: Pick<FieldMetadataItemRelation, 'targetObjectMetadata'> | null;
  })[];
};
