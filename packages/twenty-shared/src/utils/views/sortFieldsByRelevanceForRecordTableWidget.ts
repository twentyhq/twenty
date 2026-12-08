import {
  FieldMetadataType,
  type PartialFieldMetadataItem,
  RelationType,
} from '@/types';

import { isDefined } from '@/utils/validation/isDefined';

export type RecordTableWidgetField = Pick<
  PartialFieldMetadataItem,
  'id' | 'type'
> & {
  settings?: object | null;
};

const isReverseRelation = (field: RecordTableWidgetField) =>
  field.type === FieldMetadataType.RELATION &&
  isDefined(field.settings) &&
  'relationType' in field.settings &&
  field.settings.relationType === RelationType.ONE_TO_MANY;

export const sortFieldsByRelevanceForRecordTableWidget = (
  labelIdentifierFieldMetadataId: string | null,
) => {
  return (
    fieldA: RecordTableWidgetField,
    fieldB: RecordTableWidgetField,
  ): number => {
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
