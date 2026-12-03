import { msg } from '@lingui/core/macro';

import { FieldMetadataExceptionCode } from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { type FlatFieldMetadataValidationError } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata-validation-error.type';

export const buildInvalidFormulaError = ({
  errorMessage,
  value,
}: {
  errorMessage: string;
  value: string;
}): FlatFieldMetadataValidationError => ({
  code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
  message: `Invalid formula: ${errorMessage}`,
  userFriendlyMessage: msg`Invalid formula: ${errorMessage}`,
  value,
});
