import { describe, expect, it } from 'vitest';

import { toEnrichIpInput } from 'src/logic-functions/utils/to-enrich-ip-input';

const buildRoutePayload = (body: { ip?: string; minConfidence?: string } | null) => ({
  headers: {},
  queryStringParameters: {},
  pathParameters: {},
  body,
  isBase64Encoded: false,
  requestContext: { http: { method: 'POST', path: '/people-data-labs/enrich-ip' } },
  userWorkspaceId: null,
});

describe('toEnrichIpInput', () => {
  it('returns a workflow or tool input as is', () => {
    expect(toEnrichIpInput({ ip: '72.212.42.169', minConfidence: 'high' })).toEqual({
      ip: '72.212.42.169',
      minConfidence: 'high',
    });
  });

  it('reads the input from the body of an HTTP route call', () => {
    expect(toEnrichIpInput(buildRoutePayload({ ip: '72.212.42.169' }))).toEqual({
      ip: '72.212.42.169',
    });
  });

  it('returns an empty input when the HTTP route call has no body', () => {
    expect(toEnrichIpInput(buildRoutePayload(null))).toEqual({});
  });
});
