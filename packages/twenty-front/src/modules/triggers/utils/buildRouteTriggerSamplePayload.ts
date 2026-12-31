import { HTTPMethod } from 'twenty-shared/types';

import { type TriggerRouteSettings } from '@/triggers/types/TriggerSettings';

export const buildRouteTriggerSamplePayload = ({
  httpMethods,
  path,
}: Pick<TriggerRouteSettings, 'httpMethods' | 'path'>): object => {
  const httpMethod = httpMethods.at(0);

  return {
    headers: {},
    queryStringParameters: {},
    pathParameters: {},
    body: httpMethod === HTTPMethod.GET ? null : {},
    isBase64Encoded: false,
    requestContext: { http: { method: httpMethod, path: `/s${path ?? ''}` } },
  };
};
