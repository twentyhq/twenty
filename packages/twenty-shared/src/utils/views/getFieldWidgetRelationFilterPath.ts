import { RelationType } from '@/types';
import { isDefined } from '@/utils/validation/isDefined';

type RelationHop = {
  relationTargetObjectMetadataId?: string | null;
  relationTargetFieldMetadataId?: string | null;
};

export const getFieldWidgetRelationFilterPath = ({
  sourceField,
  sourceRelationType,
  secondHop,
}: {
  sourceField?: RelationHop | null;
  sourceRelationType?: RelationType | null;
  secondHop?: RelationHop | null;
}) => {
  const lastHop = secondHop ?? sourceField;

  return {
    targetObjectMetadataId:
      lastHop?.relationTargetObjectMetadataId ?? undefined,
    inverseFieldMetadataId: lastHop?.relationTargetFieldMetadataId ?? undefined,
    // A many-to-one first hop already supplies its related record as the current record.
    relationTargetFieldMetadataId:
      isDefined(secondHop) && sourceRelationType === RelationType.ONE_TO_MANY
        ? (sourceField?.relationTargetFieldMetadataId ?? null)
        : null,
  };
};
