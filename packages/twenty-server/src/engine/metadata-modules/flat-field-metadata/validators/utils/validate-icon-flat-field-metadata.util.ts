import { msg } from '@lingui/core/macro';
import { type FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { FieldMetadataExceptionCode } from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { type FlatFieldMetadataValidationError } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata-validation-error.type';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';

export const validateIconFlatFieldMetadata = ({
  flatEntityToValidate: { defaultValue },
}: {
  flatEntityToValidate: Pick<
    UniversalFlatFieldMetadata<FieldMetadataType.ICON>,
    'defaultValue'
  >;
}): FlatFieldMetadataValidationError[] => {
  if (!isDefined(defaultValue)) {
    return [];
  }

  return [
    {
      code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
      message: 'Icon field does not support a default value',
      userFriendlyMessage: msg`Icon fields do not take a default value`,
    },
  ];
};
