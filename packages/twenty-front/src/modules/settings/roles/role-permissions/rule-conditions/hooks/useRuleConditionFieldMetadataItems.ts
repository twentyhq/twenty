/* @license Enterprise */

import { useMemo } from 'react';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useFilterableFieldMetadataItems } from '@/object-record/record-filter/hooks/useFilterableFieldMetadataItems';
import { isRuleConditionMorphRelationField } from '@/settings/roles/role-permissions/rule-conditions/utils/isRuleConditionMorphRelationField';

export const useRuleConditionFieldMetadataItems = (
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'id' | 'fields'>,
) => {
  const { filterableFieldMetadataItems } = useFilterableFieldMetadataItems(
    objectMetadataItem.id,
  );

  const morphRelationFieldMetadataItems = useMemo(
    () => objectMetadataItem.fields.filter(isRuleConditionMorphRelationField),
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
