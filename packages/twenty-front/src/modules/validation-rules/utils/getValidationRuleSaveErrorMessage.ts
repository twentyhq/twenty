import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { isDefined } from 'twenty-shared/utils';

import { classifyMetadataError } from '@/metadata-error-handler/utils/classifyMetadataError';
import { getErrorMessageFromApolloError } from '~/utils/get-error-message-from-apollo-error.util';

export const getValidationRuleSaveErrorMessage = (
  error: unknown,
): string | undefined => {
  if (!(error instanceof CombinedGraphQLErrors)) {
    return undefined;
  }

  const classification = classifyMetadataError({
    error,
    primaryMetadataName: 'validationRule',
  });

  if (classification.type === 'v2-validation') {
    const validationError =
      classification.extensions.errors.validationRule?.[0]?.errors[0];

    if (isDefined(validationError)) {
      return validationError.userFriendlyMessage ?? validationError.message;
    }
  }

  return getErrorMessageFromApolloError(error);
};
