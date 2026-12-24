import { afterEach, describe, expect, it, vi } from 'vitest';

import { firefliesApiRequest } from 'src/logic-functions/utils/fireflies-api-request';
import { isDefined } from 'src/utils/is-defined';

describe('firefliesApiRequest', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it.each([
    { errorCode: 'request_timeout', expectedStatus: 408 },
    { errorCode: 'too_many_requests', expectedStatus: 429 },
    { errorCode: 'invariant_violation', expectedStatus: 500 },
  ])(
    'maps Fireflies $errorCode errors returned over HTTP 200 to status $expectedStatus',
    async ({ errorCode, expectedStatus }) => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockImplementation(
          async () =>
            new Response(
              JSON.stringify({
                errors: [
                  {
                    message: 'Fireflies request failed',
                    extensions: { code: errorCode },
                  },
                ],
              }),
              { status: 200 },
            ),
        ),
      );

      const result = await firefliesApiRequest({
        apiKey: 'api-key',
        query: 'query Test { user { user_id } }',
      });

      expect(result).toEqual(
        expect.objectContaining({
          ok: false,
          status: expectedStatus,
        }),
      );
    },
  );

  it('retries a transient server error and returns the eventual success', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('server error', { status: 500 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: { user: { user_id: '1' } } }), {
          status: 200,
        }),
      );

    vi.stubGlobal('fetch', fetchMock);

    const result = await firefliesApiRequest({
      apiKey: 'api-key',
      query: 'query Test { user { user_id } }',
    });

    expect(result).toEqual(expect.objectContaining({ ok: true }));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('gives up after the bounded attempts on a persistent server error', async () => {
    const fetchMock = vi
      .fn()
      .mockImplementation(
        async () => new Response('server error', { status: 500 }),
      );

    vi.stubGlobal('fetch', fetchMock);

    const result = await firefliesApiRequest({
      apiKey: 'api-key',
      query: 'query Test { user { user_id } }',
    });

    expect(result).toEqual(expect.objectContaining({ ok: false, status: 500 }));
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('stops without retrying once the time limit has passed', async () => {
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort());
    const fetchMock = vi.fn().mockRejectedValue(new Error('aborted'));

    vi.stubGlobal('fetch', fetchMock);

    const result = await firefliesApiRequest({
      apiKey: 'api-key',
      query: 'query Test { user { user_id } }',
    });

    expect(result).toEqual(expect.objectContaining({ ok: false, status: 408 }));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('reports a timeout when the response body stalls', async () => {
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort());
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: vi.fn().mockRejectedValue(new Error('aborted')),
      }),
    );

    const result = await firefliesApiRequest({
      apiKey: 'api-key',
      query: 'query Test { user { user_id } }',
    });

    expect(result).toEqual(expect.objectContaining({ ok: false, status: 408 }));
  });

  it.each([
    { retryAfter: '86400', expectedMilliseconds: 86_400_000 },
    { retryAfter: undefined, expectedMilliseconds: 60_000 },
    { retryAfter: 'soon', expectedMilliseconds: 60_000 },
  ])(
    'reports a Retry-After of $retryAfter without retrying',
    async ({ retryAfter, expectedMilliseconds }) => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response('rate limited', {
          status: 429,
          headers: isDefined(retryAfter) ? { 'Retry-After': retryAfter } : {},
        }),
      );

      vi.stubGlobal('fetch', fetchMock);

      const result = await firefliesApiRequest({
        apiKey: 'api-key',
        query: 'query Test { user { user_id } }',
      });

      expect(result).toEqual(
        expect.objectContaining({
          ok: false,
          status: 429,
          retryAfterMilliseconds: expectedMilliseconds,
        }),
      );
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );
});
