import { msg } from '@lingui/core/macro';
import { fieldMetadataCategoryOptionsSchema } from 'twenty-shared/metadata';
import { type FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { FieldMetadataExceptionCode } from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { type FlatFieldMetadataTypeValidationArgs } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata-type-validator.type';
import { type FlatFieldMetadataValidationError } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata-validation-error.type';

export const validateCategoriesFlatFieldMetadata = ({
  flatEntityToValidate,
}: FlatFieldMetadataTypeValidationArgs<
  FieldMetadataType.EMAILS | FieldMetadataType.PHONES
>): FlatFieldMetadataValidationError[] => {
  const categories = flatEntityToValidate.universalSettings?.categories;

  if (!isDefined(categories)) {
    return [];
  }

  const parseResult = fieldMetadataCategoryOptionsSchema.safeParse(categories);

  if (parseResult.success) {
    return [];
  }

  const issues = parseResult.error.issues
    .map((issue) => issue.message)
    .join(', ');

  return [
    {
      code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
      message: `Invalid categories in field settings: ${issues}`,
      userFriendlyMessage: msg`Invalid categories in field settings`,
    },
  ];
};
