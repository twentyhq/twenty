import { isNonEmptyArray, isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { GraphqlRequestError } from '../errors/GraphqlRequestError';
import { i18n } from '../shared/i18n';
import { type GraphqlEndpoint } from '../types/GraphqlEndpoint';
import { type GraphqlError } from '../types/GraphqlError';
import { type Session } from '../types/Session';
import { getGraphqlErrorMessage } from './getGraphqlErrorMessage';
import { requestJson } from './requestJson';

type GraphqlResponse<TData> = {
  errors?: GraphqlError[];
  data?: TData | null;
};

export const requestGraphql = async <TData>({
  session,
  endpoint,
  query,
  variables,
}: {
  session: Session;
  endpoint: GraphqlEndpoint;
  query: string;
  variables?: Record<string, unknown>;
}): Promise<TData> => {
  const response = await requestJson<GraphqlResponse<TData>>(
    `${session.issuer}/${endpoint}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, variables }),
    },
  );

  if (isNonEmptyArray(response.errors)) {
    const [firstError] = response.errors;
    const code = firstError.extensions?.code;

    throw new GraphqlRequestError({
      message: getGraphqlErrorMessage(firstError),
      code: isString(code) ? code : undefined,
    });
  }

  if (!isDefined(response.data)) {
    throw new Error(i18n._('Twenty returned an empty response.'));
  }

  return response.data;
};
