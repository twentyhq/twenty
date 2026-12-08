import { FieldMetadataType } from '@/types';
import {
  type JunctionField,
  type JunctionObject,
} from '@/utils/junction/JunctionMetadata';
import { resolveJunctionConfig } from '@/utils/junction/resolveJunctionConfig';
import { isDefined } from '@/utils/validation/isDefined';
import { getFieldWidgetRelationFilterPath } from './getFieldWidgetRelationFilterPath';

const getRelationHop = ({
  field,
  inverseFieldMetadataId = field?.relation?.targetFieldMetadata.id,
}: {
  field?: JunctionField;
  inverseFieldMetadataId?: string;
}) => ({
  relationTargetObjectMetadataId: field?.relation?.targetObjectMetadata.id,
  relationTargetFieldMetadataId: inverseFieldMetadataId,
});

export const getFieldWidgetRelationTraversal = ({
  sourceFieldMetadataItem,
  nestedRelationFieldMetadataItem,
  findObject,
}: {
  sourceFieldMetadataItem?: JunctionField;
  nestedRelationFieldMetadataItem?: JunctionField;
  findObject: (id: string) => JunctionObject | undefined;
}) => {
  let junction: ReturnType<typeof resolveJunctionConfig> = null;
  if (
    !isDefined(nestedRelationFieldMetadataItem) &&
    sourceFieldMetadataItem?.type === FieldMetadataType.RELATION &&
    isDefined(sourceFieldMetadataItem.relation)
  ) {
    const { relation } = sourceFieldMetadataItem;
    junction = resolveJunctionConfig({
      settings: sourceFieldMetadataItem.settings,
      relationObjectMetadataId: relation.targetObjectMetadata.id,
      relationTargetFieldMetadataId: relation.targetFieldMetadata.id,
      sourceObjectMetadataId: relation.sourceObjectMetadata.id,
      findObject,
    });
  }

  if (
    isDefined(junction) &&
    (!junction.isValid ||
      junction.isMorphRelation ||
      !isDefined(junction.sourceField) ||
      !isDefined(junction.targetFields[0]?.relation))
  ) {
    return getFieldWidgetRelationFilterPath({});
  }

  const secondHop =
    nestedRelationFieldMetadataItem ?? junction?.targetFields[0];

  return getFieldWidgetRelationFilterPath({
    sourceField: getRelationHop({
      field: sourceFieldMetadataItem,
      inverseFieldMetadataId: junction?.sourceField?.id,
    }),
    sourceRelationType: sourceFieldMetadataItem?.relation?.type,
    secondHop: isDefined(secondHop)
      ? getRelationHop({ field: secondHop })
      : undefined,
  });
};
