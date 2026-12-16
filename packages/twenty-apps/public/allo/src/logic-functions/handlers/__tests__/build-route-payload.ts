import { type RoutePayload } from 'twenty-sdk/define';

export const buildRoutePayload = ({
  queryStringParameters,
  headers = {},
  rawBody = '{}',
}: {
  queryStringParameters: Record<string, string>;
  headers?: Record<string, string>;
  rawBody?: string;
}): RoutePayload<unknown> => ({
  queryStringParameters,
  headers,
  pathParameters: {},
  body: null,
  rawBody,
  isBase64Encoded: false,
  requestContext: { http: { method: 'POST', path: '/webhooks/server' } },
  userWorkspaceId: null,
});
