import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { enrichIp } from 'src/logic-functions/utils/enrich-ip';

const stubFetch = ({ status, json }: { status: number; json: unknown }) => {
  const fetchMock = vi.fn((_url: string, _init?: RequestInit) =>
    Promise.resolve({ status, json: () => Promise.resolve(json) }),
  );
  vi.stubGlobal('fetch', fetchMock);

  return fetchMock;
};

describe('enrichIp', () => {
  beforeEach(() => {
    process.env.PDL_API_KEY = 'secret-key';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.PDL_API_KEY;
  });

  it('sends a GET to the IP enrich endpoint with the API key and no body', async () => {
    const fetchMock = stubFetch({ status: 404, json: { status: 404 } });

    await enrichIp({ ip: '72.212.42.169' });

    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      'https://api.peopledatalabs.com/v5/ip/enrich?ip=72.212.42.169',
      { method: 'GET', headers: { 'X-Api-Key': 'secret-key' }, body: undefined },
    );
  });

  it('url-encodes an IPv6 address and the minimum confidence', async () => {
    const fetchMock = stubFetch({ status: 404, json: { status: 404 } });

    await enrichIp({ ip: '2001:db8::1', minConfidence: 'very high' });

    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.peopledatalabs.com/v5/ip/enrich?ip=2001%3Adb8%3A%3A1&min_confidence=very+high',
    );
  });

  it('returns the matched data envelope', async () => {
    stubFetch({
      status: 200,
      json: {
        status: 200,
        data: { ip: { address: '72.212.42.169' }, company: { id: 'pdl-1' } },
      },
    });

    expect(await enrichIp({ ip: '72.212.42.169' })).toEqual({
      outcome: 'matched',
      httpStatus: 200,
      likelihood: undefined,
      data: { ip: { address: '72.212.42.169' }, company: { id: 'pdl-1' } },
    });
  });

  it('maps a 404 to not_found', async () => {
    stubFetch({
      status: 404,
      json: { status: 404, error: { type: 'not_found', message: 'No records' } },
    });

    expect(await enrichIp({ ip: '72.212.42.169' })).toEqual({
      outcome: 'not_found',
      httpStatus: 404,
    });
  });
});
