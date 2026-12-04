/* @license Enterprise */

import { useMemo } from 'react';
import { FieldMetadataType } from 'twenty-shared/types';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useFilterableFieldMetadataItems } from '@/object-record/record-filter/hooks/useFilterableFieldMetadataItems';
import { RelationType } from '~/generated-metadata/graphql';

export const useRuleConditionFieldMetadataItems = (
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'id' | 'fields'>,
) => {
  const { filterableFieldMetadataItems } = useFilterableFieldMetadataItems(
    objectMetadataItem.id,
  );

  const morphRelationFieldMetadataItems = useMemo(
    () =>
      objectMetadataItem.fields.filter(
        (fieldMetadataItem) =>
          fieldMetadataItem.isActive === true &&
          fieldMetadataItem.type === FieldMetadataType.MORPH_RELATION &&
          (fieldMetadataItem.morphRelations ?? []).some(
            (morphRelation) => morphRelation.type === RelationType.MANY_TO_ONE,
          ),
      ),
    [objectMetadataItem.fields],
  );

  const ruleConditionFieldMetadataItems = useMemo(
    () => [...filterableFieldMetadataItems, ...morphRelationFieldMetadataItems],
    [filterableFieldMetadataItems, morphRelationFieldMetadataItems],
  );

  return {
    filterableFieldMetadataItems,
    morphRelationFieldMetadataItems,
    ruleConditionFieldMetadataItems,
  };
};
