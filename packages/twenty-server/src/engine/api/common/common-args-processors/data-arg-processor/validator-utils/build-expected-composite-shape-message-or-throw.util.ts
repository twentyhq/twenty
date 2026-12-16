import { compositeTypeDefinitions } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';
import { STANDARD_ERROR_MESSAGE } from 'src/engine/constants/standard-error-message.constant';
import { type CompositeFieldMetadataType } from 'src/engine/metadata-modules/field-metadata/types/composite-field-metadata-type.type';

export const buildExpectedCompositeShapeMessageOrThrow = (
  fieldType: CompositeFieldMetadataType,
): string => {
  const compositeType = compositeTypeDefinitions.get(fieldType);

  if (!isDefined(compositeType)) {
    throw new CommonQueryRunnerException(
      `Composite type definition not found for type: ${fieldType}`,
      CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
      { userFriendlyMessage: STANDARD_ERROR_MESSAGE },
    );
  }

  const subFieldNames = compositeType.properties.map(
    (property) => property.name,
  );

  return `Expected an object with sub-fields: ${subFieldNames.join(', ')}.`;
};
