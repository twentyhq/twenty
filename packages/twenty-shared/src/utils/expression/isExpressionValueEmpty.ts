import { EXPRESSION_EMPTINESS_SUBFIELDS_BY_COMPOSITE_TYPE } from '@/constants/ExpressionEmptinessSubfieldsByCompositeType';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { isNonEmptyString } from '@/utils/typeguard/isNonEmptyString';
import { isPlainObject } from '@/utils/typeguard/isPlainObject';
import { isDefined } from '@/utils/validation/isDefined';
import {
  expressionCompositeFieldTypeByValue,
  expressionNullPlaceholders,
} from '@/utils/expression/expressionValueRegistry';

export const isExpressionValueEmpty = (value: unknown): boolean => {
  if (!isDefined(value) || value === '') {
    return true;
  }

  if (Array.isArray(value)) {
    return value.length === 0;
  }

  if (!isPlainObject(value) || value instanceof Date) {
    return false;
  }

  if (expressionNullPlaceholders.has(value)) {
    return true;
  }

  const compositeFieldType = expressionCompositeFieldTypeByValue.get(value);

  if (compositeFieldType === FieldMetadataType.RICH_TEXT) {
    return (
      !isNonEmptyString(value.markdown) || value.markdown.trim().length === 0
    );
  }

  const emptinessSubfields = isDefined(compositeFieldType)
    ? EXPRESSION_EMPTINESS_SUBFIELDS_BY_COMPOSITE_TYPE[compositeFieldType]
    : undefined;

  const subfieldValues = isDefined(emptinessSubfields)
    ? emptinessSubfields.map((subfieldName) => value[subfieldName])
    : Object.values(value);

  return subfieldValues.every(isExpressionValueEmpty);
};
