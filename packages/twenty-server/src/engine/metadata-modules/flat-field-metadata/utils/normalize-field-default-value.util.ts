import {
  type FieldMetadataDefaultValueForAnyType,
  FieldMetadataType,
} from 'twenty-shared/types';

import { CommonQueryRunnerException } from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';
import { isCompositeFieldMetadataType } from 'src/engine/metadata-modules/field-metadata/utils/is-composite-field-metadata-type.util';
import { normalizeIconDefaultValueOrThrow } from 'src/engine/metadata-modules/flat-field-metadata/utils/normalize-icon-default-value-or-throw.util';
import { nullifyEmptyCompositeDefaultValue } from 'src/engine/metadata-modules/flat-field-metadata/utils/nullify-empty-composite-default-value.util';

const normalizeIconDefaultValueWhenValid = (
  defaultValue: FieldMetadataDefaultValueForAnyType,
): FieldMetadataDefaultValueForAnyType => {
  try {
    return normalizeIconDefaultValueOrThrow({
      defaultValue,
      fieldName: 'defaultValue',
    });
  } catch (error) {
    if (!(error instanceof CommonQueryRunnerException)) {
      throw error;
    }

    return defaultValue;
  }
};

export const normalizeFieldDefaultValue = ({
  defaultValue,
  fieldType,
}: {
  defaultValue: FieldMetadataDefaultValueForAnyType;
  fieldType: FieldMetadataType;
}): FieldMetadataDefaultValueForAnyType => {
  if (isCompositeFieldMetadataType(fieldType)) {
    return nullifyEmptyCompositeDefaultValue({ defaultValue, fieldType });
  }

  if (fieldType === FieldMetadataType.ICON) {
    return normalizeIconDefaultValueWhenValid(defaultValue);
  }

  return defaultValue;
};
