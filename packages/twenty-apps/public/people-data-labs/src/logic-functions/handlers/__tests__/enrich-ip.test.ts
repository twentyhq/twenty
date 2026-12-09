import { beforeEach, describe, expect, it, vi } from 'vitest';
import { chargeCredits } from 'twenty-sdk/billing';

import { PdlConfigError } from 'src/logic-functions/errors/pdl-config-error';
import { enrichIpCore } from 'src/logic-functions/handlers/enrich-ip';
import { enrichIp } from 'src/logic-functions/utils/enrich-ip';

vi.mock('src/logic-functions/utils/enrich-ip', () => ({
  enrichIp: vi.fn(),
}));

vi.mock('twenty-sdk/billing', () => ({
  chargeCredits: vi.fn(async () => undefined),
}));

const enrichIpMock = vi.mocked(enrichIp);

const IP = '72.212.42.169';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('enrichIpCore', () => {
  it('returns the company and charges one IP match', async () => {
    enrichIpMock.mockResolvedValue({
      outcome: 'matched',
      httpStatus: 200,
      data: {
        ip: { address: IP },
        company: {
          id: 'pdl-1',
          display_name: 'Acme Corp',
          website: 'acme.com',
          confidence: 'high',
        },
      },
    });

    const result = await enrichIpCore({ input: { ip: ` ${IP} ` } });

    expect(enrichIpMock).toHaveBeenCalledExactlyOnceWith({
      ip: IP,
      minConfidence: undefined,
    });
    expect(result).toMatchObject({
      success: true,
      ip: IP,
      status: 'MATCHED',
      company: {
        pdlId: 'pdl-1',
        name: 'Acme Corp',
        website: 'acme.com',
        confidence: 'high',
      },
      message: 'Matched Acme Corp with People Data Labs.',
    });
    expect(chargeCredits).toHaveBeenCalledExactlyOnceWith({
      creditsUsedMicro: 75_000,
      operationType: 'CODE_EXECUTION',
      quantity: 1,
      resourceContext: 'pdl/ip',
    });
  });

  it('forwards the minimum confidence', async () => {
    enrichIpMock.mockResolvedValue({ outcome: 'not_found', httpStatus: 404 });

    await enrichIpCore({ input: { ip: IP, minConfidence: 'very high' } });

    expect(enrichIpMock).toHaveBeenCalledExactlyOnceWith({
      ip: IP,
      minConfidence: 'very high',
    });
  });

  it.each(['', null])(
    'treats the minimum confidence %j as not set',
    async (minConfidence) => {
      enrichIpMock.mockResolvedValue({ outcome: 'not_found', httpStatus: 404 });

      await enrichIpCore({ input: { ip: IP, minConfidence } });

      expect(enrichIpMock).toHaveBeenCalledExactlyOnceWith({
        ip: IP,
        minConfidence: undefined,
      });
    },
  );

  it('reports NOT_FOUND without charging when PDL has no record', async () => {
    enrichIpMock.mockResolvedValue({ outcome: 'not_found', httpStatus: 404 });

    const result = await enrichIpCore({ input: { ip: IP } });

    expect(result).toEqual({
      success: true,
      ip: IP,
      status: 'NOT_FOUND',
      message: 'People Data Labs found no company for this IP address.',
    });
    expect(chargeCredits).not.toHaveBeenCalled();
  });

  it('reports NOT_FOUND without charging when the match has no company', async () => {
    enrichIpMock.mockResolvedValue({
      outcome: 'matched',
      httpStatus: 200,
      data: { ip: { address: IP }, company: null },
    });

    const result = await enrichIpCore({ input: { ip: IP } });

    expect(result.status).toBe('NOT_FOUND');
    expect(chargeCredits).not.toHaveBeenCalled();
  });

  it('reports SKIPPED without charging when PDL declines the IP', async () => {
    enrichIpMock.mockResolvedValue({
      outcome: 'error',
      httpStatus: 400,
      message: 'Cannot Enrich IP',
    });

    const result = await enrichIpCore({ input: { ip: IP } });

    expect(result).toEqual({
      success: true,
      ip: IP,
      status: 'SKIPPED',
      message:
        'People Data Labs cannot enrich this IP address (hosting provider, proxy, Tor, relay or service).',
    });
    expect(chargeCredits).not.toHaveBeenCalled();
  });

  it.each([undefined, null, '', 'not-an-ip', '999.1.1.1', 1234, { address: IP }])(
    'rejects the invalid IP %j without calling PDL',
    async (ip) => {
      const result = await enrichIpCore({ input: { ip } });

      expect(result.status).toBe('ERROR');
      expect(result.success).toBe(false);
      expect(result.error).toBe('A valid IPv4 or IPv6 address is required.');
      expect(enrichIpMock).not.toHaveBeenCalled();
      expect(chargeCredits).not.toHaveBeenCalled();
    },
  );

  it('accepts an IPv6 address', async () => {
    enrichIpMock.mockResolvedValue({ outcome: 'not_found', httpStatus: 404 });

    const result = await enrichIpCore({ input: { ip: '2001:db8::1' } });

    expect(result.status).toBe('NOT_FOUND');
  });

  it.each(['certain', 3, true, ['high']])(
    'rejects the invalid minimum confidence %j without calling PDL',
    async (minConfidence) => {
      const result = await enrichIpCore({ input: { ip: IP, minConfidence } });

      expect(result.status).toBe('ERROR');
      expect(result.error).toBe(
        'Minimum confidence must be one of: very low, low, moderate, high, very high.',
      );
      expect(enrichIpMock).not.toHaveBeenCalled();
      expect(chargeCredits).not.toHaveBeenCalled();
    },
  );

  it('hides PDL account errors behind the access message', async () => {
    enrichIpMock.mockResolvedValue({
      outcome: 'error',
      httpStatus: 402,
      message: 'You have reached your account maximum',
    });

    const result = await enrichIpCore({ input: { ip: IP } });

    expect(result.status).toBe('ERROR');
    expect(result.error).toBe(
      'People Data Labs enrichment is unavailable. Contact your workspace admin.',
    );
  });

  it('reports the access message when the API key is missing', async () => {
    enrichIpMock.mockRejectedValue(new PdlConfigError('PDL_API_KEY is not set.'));

    const result = await enrichIpCore({ input: { ip: IP } });

    expect(result.status).toBe('ERROR');
    expect(result.error).toBe(
      'People Data Labs enrichment is unavailable. Contact your workspace admin.',
    );
  });

  it('reports other PDL errors with their message', async () => {
    enrichIpMock.mockResolvedValue({
      outcome: 'error',
      httpStatus: 500,
      message: 'boom',
    });

    const result = await enrichIpCore({ input: { ip: IP } });

    expect(result).toMatchObject({ success: false, status: 'ERROR', error: 'boom' });
    expect(chargeCredits).not.toHaveBeenCalled();
  });
});
