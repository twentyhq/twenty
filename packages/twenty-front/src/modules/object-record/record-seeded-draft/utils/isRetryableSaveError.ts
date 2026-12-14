import { CombinedGraphQLErrors, ServerError } from '@apollo/client/errors';

export const isRetryableSaveError = (error: unknown) => {
  if (CombinedGraphQLErrors.is(error)) {
    return false;
  }

  if (ServerError.is(error)) {
    return error.statusCode >= 500;
  }

  return true;
};
