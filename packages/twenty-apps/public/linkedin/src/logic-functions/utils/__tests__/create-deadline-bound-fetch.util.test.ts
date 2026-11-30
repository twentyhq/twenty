import { afterEach, describe, expect, it, vi } from 'vitest';

import { createDeadlineBoundFetch } from 'src/logic-functions/utils/create-deadline-bound-fetch.util';
import { isTransientLinkedinError } from 'src/logic-functions/utils/is-transient-linkedin-error.util';

describe('createDeadlineBoundFetch', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('keeps the status of a failed response so it can be retried', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response('down', {
            status: 503,
            statusText: 'Service Unavailable',
          }),
        ),
    );

    const error = await createDeadlineBoundFetch({
      deadlineAtMs: Date.now() + 1_000,
    })('https://twenty.example/graphql').catch((caught: unknown) => caught);

    expect(error).toMatchObject({ status: 503 });
    expect(isTransientLinkedinError(error)).toBe(true);
  });

  it('returns a successful response', async () => {
    const response = new Response('{}', { status: 200 });

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));

    await expect(
      createDeadlineBoundFetch({ deadlineAtMs: Date.now() + 1_000 })(
        'https://twenty.example/graphql',
      ),
    ).resolves.toBe(response);
  });
});
