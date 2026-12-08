import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { RelationType } from '~/generated-metadata/graphql';
import { getFieldRelations } from 'twenty-shared/utils';

export const isJunctionLikeObject = (
  fields: Pick<
    FieldMetadataItem,
    'isSystem' | 'isSystemSideEffect' | 'relation' | 'morphRelations'
  >[],
) =>
  fields.every(
    (field) =>
      field.isSystem ||
      field.isSystemSideEffect ||
      getFieldRelations(field).every(
        ({ type }) => type === RelationType.MANY_TO_ONE,
      ),
  );
