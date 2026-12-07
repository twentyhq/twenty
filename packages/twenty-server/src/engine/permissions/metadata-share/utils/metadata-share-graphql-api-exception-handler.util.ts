/* @license Enterprise */

import { assertUnreachable } from 'twenty-shared/utils';

import {
  NotFoundError,
  UserInputError,
} from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import {
  type MetadataShareException,
  MetadataShareExceptionCode,
} from 'src/engine/permissions/metadata-share/metadata-share.exception';

export const metadataShareGraphqlApiExceptionHandler = (
  error: MetadataShareException,
) => {
  switch (error.code) {
    case MetadataShareExceptionCode.METADATA_NOT_FOUND:
      throw new NotFoundError(error);
    case MetadataShareExceptionCode.METADATA_NOT_PRIVATE:
    case MetadataShareExceptionCode.INVALID_SHARED_WITH_USER_WORKSPACE:
      throw new UserInputError(error);
    default: {
      return assertUnreachable(error.code);
    }
  }
};
