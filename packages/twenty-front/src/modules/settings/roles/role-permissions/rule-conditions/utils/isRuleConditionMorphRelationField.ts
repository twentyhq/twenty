import { FieldMetadataType } from 'twenty-shared/types';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { RelationType } from '~/generated-metadata/graphql';

export const isRuleConditionMorphRelationField = (
  fieldMetadataItem: Pick<
    FieldMetadataItem,
    'isActive' | 'type' | 'morphRelations'
  >,
) =>
  fieldMetadataItem.isActive &&
  fieldMetadataItem.type === FieldMetadataType.MORPH_RELATION &&
  (fieldMetadataItem.morphRelations ?? []).some(
    (morphRelation) => morphRelation.type === RelationType.MANY_TO_ONE,
  );
