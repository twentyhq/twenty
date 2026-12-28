import {
  FieldMetadataType,
  RelationType,
  type ExpressionFieldDescriptor,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

export type LegacyTriggerConditionFieldRow = {
  objectMetadataId: string;
  name: string;
  type: FieldMetadataType;
  universalIdentifier: string;
  relationType: RelationType | null;
  relationTargetObjectMetadataId: string | null;
};

const toScalarConditionField = ({
  name,
  type,
  universalIdentifier,
}: Pick<
  LegacyTriggerConditionFieldRow,
  'name' | 'type' | 'universalIdentifier'
>): ExpressionFieldDescriptor => ({
  name,
  type,
  universalIdentifier,
});

export const buildLegacyTriggerConditionFields = ({
  objectMetadataId,
  fieldRowsByObjectMetadataId,
}: {
  objectMetadataId: string;
  fieldRowsByObjectMetadataId: Map<string, LegacyTriggerConditionFieldRow[]>;
}): ExpressionFieldDescriptor[] =>
  (fieldRowsByObjectMetadataId.get(objectMetadataId) ?? []).map((fieldRow) => {
    const { type, relationType, relationTargetObjectMetadataId } = fieldRow;

    if (type !== FieldMetadataType.RELATION || !isDefined(relationType)) {
      return toScalarConditionField(fieldRow);
    }

    if (
      relationType !== RelationType.MANY_TO_ONE ||
      !isDefined(relationTargetObjectMetadataId)
    ) {
      return { ...toScalarConditionField(fieldRow), relationType };
    }

    return {
      ...toScalarConditionField(fieldRow),
      relationType,
      relationTargetFields: (
        fieldRowsByObjectMetadataId.get(relationTargetObjectMetadataId) ?? []
      ).map(toScalarConditionField),
    };
  });
