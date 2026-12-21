import { msg } from '@lingui/core/macro';
import { isNull } from '@sniptt/guards';
import { FieldMetadataType, type IconMetadata } from 'twenty-shared/types';

import { buildExpectedCompositeShapeMessageOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/build-expected-composite-shape-message-or-throw.util';
import { validateIconColorSubFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-icon-color-sub-field-or-throw.util';
import { validateRawJsonFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-raw-json-field-or-throw.util';
import { validateTextFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-text-field-or-throw.util';
import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';

export const validateIconFieldOrThrow = ({
  value,
  fieldName,
}: {
  value: unknown;
  fieldName: string;
}): Partial<Record<keyof IconMetadata, string | null>> | null => {
  const expectedShapeMessage = buildExpectedCompositeShapeMessageOrThrow(
    FieldMetadataType.ICON,
  );
  const preValidatedValue = validateRawJsonFieldOrThrow(
    value,
    fieldName,
    expectedShapeMessage,
  );

  if (isNull(preValidatedValue)) {
    return null;
  }

  const validatedValue: Partial<Record<keyof IconMetadata, string | null>> = {};

  for (const [subField, subFieldValue] of Object.entries(preValidatedValue)) {
    switch (subField) {
      case 'name':
        validatedValue.name = validateTextFieldOrThrow(
          subFieldValue,
          `${fieldName}.${subField}`,
        );
        break;
      case 'color':
      case 'backgroundColor':
        validatedValue[subField] = validateIconColorSubFieldOrThrow({
          value: subFieldValue,
          fieldName: `${fieldName}.${subField}`,
        });
        break;
      default:
        throw new CommonQueryRunnerException(
          `Invalid subfield ${subField} for icon field "${fieldName}". ${expectedShapeMessage}`,
          CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
          { userFriendlyMessage: msg`Invalid value for icon.` },
        );
    }
  }

  return validatedValue;
};
