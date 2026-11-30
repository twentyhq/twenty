import { type GraphqlError } from '../types/GraphqlError';

export const getGraphqlErrorMessage = (error: GraphqlError): string =>
  error.extensions?.userFriendlyMessage ?? error.message;
