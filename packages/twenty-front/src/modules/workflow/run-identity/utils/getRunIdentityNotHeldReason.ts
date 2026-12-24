import { isString } from '@sniptt/guards';

import { getGraphqlErrorExtensionsFromError } from '~/utils/get-graphql-error-extensions-from-error.util';
import { isGraphqlErrorOfType } from '~/utils/is-graphql-error-of-type.util';

export const getRunIdentityNotHeldReason = (
  error: unknown,
): string | undefined => {
  if (!isGraphqlErrorOfType(error, 'RUN_IDENTITY_NOT_HELD')) {
    return undefined;
  }

  const reason = getGraphqlErrorExtensionsFromError(error)?.userFriendlyMessage;

  return isString(reason) ? reason : error.message;
};
