import { FieldMetadataType, RelationType } from '@/types';

import { isDefined } from '@/utils/validation/isDefined';

type WidgetField = {
  id: string;
  type: FieldMetadataType;
  settings?: object | null;
};

const isReverseRelation = (field: WidgetField) =>
  field.type === FieldMetadataType.RELATION &&
  isDefined(field.settings) &&
  'relationType' in field.settings &&
  field.settings.relationType === RelationType.ONE_TO_MANY;

export const sortFieldsByRelevanceForRecordTableWidget = (
  labelIdentifierFieldMetadataId: string | null,
) => {
  return (fieldA: WidgetField, fieldB: WidgetField): number => {
    if (fieldA.id === labelIdentifierFieldMetadataId) {
      return -1;
    }

    if (fieldB.id === labelIdentifierFieldMetadataId) {
      return 1;
    }

    const isFieldAReverseSide = isReverseRelation(fieldA);
    const isFieldBReverseSide = isReverseRelation(fieldB);

    if (isFieldAReverseSide && !isFieldBReverseSide) {
      return 1;
    }
    if (!isFieldAReverseSide && isFieldBReverseSide) {
      return -1;
    }

    const isFieldARelation = fieldA.type === FieldMetadataType.RELATION;
    const isFieldBRelation = fieldB.type === FieldMetadataType.RELATION;

    if (isFieldARelation && !isFieldBRelation) {
      return 1;
    }

    if (!isFieldARelation && isFieldBRelation) {
      return -1;
    }

    return 0;
  };
};
