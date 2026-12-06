import { isCalendarNetworkError } from 'src/modules/calendar/calendar-event-import-manager/drivers/utils/is-calendar-network-error.util';

const errorWithCode = (code: string, message = `network failure ${code}`) =>
  Object.assign(new Error(message), { code });

describe('isCalendarNetworkError', () => {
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
    expect(isCalendarNetworkError(errorWithCode(code))).toBe(true);
  });

  it('reads the code from the cause of an undici "fetch failed" error', () => {
    const error = Object.assign(new TypeError('fetch failed'), {
      cause: errorWithCode('UND_ERR_SOCKET', 'other side closed'),
    });

    expect(isCalendarNetworkError(error)).toBe(true);
  });

  it('rejects errors that are not transport failures', () => {
    expect(isCalendarNetworkError(errorWithCode('ERR_BAD_REQUEST'))).toBe(
      false,
    );
    expect(isCalendarNetworkError(new Error('Invalid credentials'))).toBe(
      false,
    );
    expect(isCalendarNetworkError(undefined)).toBe(false);
  });
});
