import { type FieldMetadataType } from 'twenty-shared/types';

import { CommonQueryRunnerException } from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';
import { FieldMetadataExceptionCode } from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { type FlatFieldMetadataValidationError } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata-validation-error.type';
import { normalizeIconDefaultValueOrThrow } from 'src/engine/metadata-modules/flat-field-metadata/utils/normalize-icon-default-value-or-throw.util';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';

export const validateIconFlatFieldMetadata = ({
  flatEntityToValidate: { defaultValue, name },
}: {
  flatEntityToValidate: Pick<
    UniversalFlatFieldMetadata<FieldMetadataType.ICON>,
    'defaultValue' | 'name'
  >;
}): FlatFieldMetadataValidationError[] => {
  try {
    normalizeIconDefaultValueOrThrow({ defaultValue, fieldName: name });

    return [];
  } catch (error) {
    if (!(error instanceof CommonQueryRunnerException)) {
      throw error;
    }

    return [
      {
        code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
        message: error.message,
        userFriendlyMessage: error.userFriendlyMessage,
        value: defaultValue,
      },
    ];
  }
};
