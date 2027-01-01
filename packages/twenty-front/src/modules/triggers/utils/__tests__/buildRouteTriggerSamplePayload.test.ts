import { HTTPMethod } from 'twenty-shared/types';

import { buildRouteTriggerSamplePayload } from '@/triggers/utils/buildRouteTriggerSamplePayload';

describe('buildRouteTriggerSamplePayload', () => {
  it('omits the body for GET requests only', () => {
    expect(
      buildRouteTriggerSamplePayload({
        path: '/hello',
        httpMethods: [HTTPMethod.GET],
      }),
    ).toMatchObject({
      body: null,
      requestContext: { http: { method: HTTPMethod.GET, path: '/s/hello' } },
    });
    expect(
      buildRouteTriggerSamplePayload({
        path: '/hello',
        httpMethods: [HTTPMethod.POST],
      }),
    ).toMatchObject({ body: {} });
  });
});
