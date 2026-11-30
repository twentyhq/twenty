import { isNonEmptyString } from '@sniptt/guards';

import { type GraphqlError } from '../types/GraphqlError';

export const getGraphqlErrorMessage = ({
  message,
  extensions,
}: Pick<GraphqlError, 'message' | 'extensions'>): string =>
  isNonEmptyString(extensions?.userFriendlyMessage)
    ? extensions.userFriendlyMessage
    : message;
