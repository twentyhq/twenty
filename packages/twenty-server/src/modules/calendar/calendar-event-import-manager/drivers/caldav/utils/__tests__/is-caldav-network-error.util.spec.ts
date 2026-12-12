import { isCalDAVNetworkError } from 'src/modules/calendar/calendar-event-import-manager/drivers/caldav/utils/is-caldav-network-error.util';

const errorWithCode = ({
  code,
  message = `network failure ${code}`,
}: {
  code: string;
  message?: string;
}) => Object.assign(new Error(message), { code });

describe('isCalDAVNetworkError', () => {
  it.each([
    'ECONNRESET',
    'ECONNREFUSED',
    'ETIMEDOUT',
    'ENETUNREACH',
    'EHOSTUNREACH',
    'EAI_AGAIN',
    'ENOTFOUND',
    'ERR_CANCELED',
  ])('recognises %s', (code) => {
    expect(isCalDAVNetworkError(errorWithCode({ code }))).toBe(true);
  });

  it('reads the code from the cause of an undici "fetch failed" error', () => {
    const error = Object.assign(new TypeError('fetch failed'), {
      cause: errorWithCode({
        code: 'UND_ERR_SOCKET',
        message: 'other side closed',
      }),
    });

    expect(isCalDAVNetworkError(error)).toBe(true);
  });

  it('rejects errors that are not transport failures', () => {
    expect(
      isCalDAVNetworkError(errorWithCode({ code: 'ERR_BAD_REQUEST' })),
    ).toBe(false);
    expect(isCalDAVNetworkError(new Error('Invalid credentials'))).toBe(false);
    expect(isCalDAVNetworkError(undefined)).toBe(false);
  });
});
