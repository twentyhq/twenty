import { AxiosError, CanceledError } from 'axios';

import { parseCalDAVError } from 'src/modules/calendar/calendar-event-import-manager/drivers/caldav/utils/parse-caldav-error.util';
import { CalendarEventImportDriverExceptionCode } from 'src/modules/calendar/calendar-event-import-manager/drivers/exceptions/calendar-event-import-driver.exception';

const expectCode = (
  message: string,
  code: CalendarEventImportDriverExceptionCode,
) => {
  expect(parseCalDAVError(new Error(message)).code).toBe(code);
};

describe('parseCalDAVError', () => {
  it.each([
    'no account for smartCollectionSync',
    'no account for fetchAddressBooks',
    'no account for fetchCalendars',
    'Must have account before syncCalendars',
    'Invalid auth method',
    'Invalid credentials',
    'cannot find principalUrl',
  ])('maps "%s" to INSUFFICIENT_PERMISSIONS', (message) => {
    expectCode(
      message,
      CalendarEventImportDriverExceptionCode.INSUFFICIENT_PERMISSIONS,
    );
  });

  it.each([
    'Collection does not exist on server',
    'cannot fetchVCards for undefined addressBook',
    'cannot find calendarUserAddresses',
    'cannot fetchCalendarObjects for undefined calendar',
    'cannot find homeUrl',
  ])('maps "%s" to NOT_FOUND', (message) => {
    expectCode(message, CalendarEventImportDriverExceptionCode.NOT_FOUND);
  });

  describe('messages tsdav interpolates', () => {
    it('maps the credentials failure raised during login to INSUFFICIENT_PERMISSIONS', () => {
      expectCode(
        'Invalid credentials: PROPFIND https://dav.example.com/ returned 401 Unauthorized',
        CalendarEventImportDriverExceptionCode.INSUFFICIENT_PERMISSIONS,
      );
    });
  });

  describe('network failures', () => {
    it('maps the axios error from a dual-stack connect timeout to SERVER_UNREACHABLE', () => {
      const ipv4Error = Object.assign(
        new Error('connect ETIMEDOUT 185.125.25.28:443'),
        { code: 'ETIMEDOUT' },
      );
      const ipv6Error = Object.assign(
        new Error('connect ENETUNREACH 2001:1600:0:aaaa::2:d:443'),
        { code: 'ENETUNREACH' },
      );
      const aggregateError = Object.assign(new Error(''), {
        name: 'AggregateError',
        errors: [ipv4Error, ipv6Error],
        code: 'ETIMEDOUT',
      });

      const exception = parseCalDAVError(
        AxiosError.from(aggregateError, undefined),
      );

      expect(exception.code).toBe(
        CalendarEventImportDriverExceptionCode.SERVER_UNREACHABLE,
      );
      expect(exception.message).toBe(
        'connect ETIMEDOUT 185.125.25.28:443; connect ENETUNREACH 2001:1600:0:aaaa::2:d:443',
      );
    });

    it('maps the request timeout abort to SERVER_UNREACHABLE', () => {
      expect(parseCalDAVError(new CanceledError()).code).toBe(
        CalendarEventImportDriverExceptionCode.SERVER_UNREACHABLE,
      );
    });

    it.each([
      'ECONNREFUSED',
      'ECONNRESET',
      'EHOSTUNREACH',
      'EAI_AGAIN',
      'ENOTFOUND',
    ])('maps the %s axios error to SERVER_UNREACHABLE', (code) => {
      expect(
        parseCalDAVError(new AxiosError(`network failure ${code}`, code)).code,
      ).toBe(CalendarEventImportDriverExceptionCode.SERVER_UNREACHABLE);
    });

    it('maps the undici "fetch failed" error by the code on its cause', () => {
      const error = Object.assign(new TypeError('fetch failed'), {
        cause: Object.assign(new Error('other side closed'), {
          code: 'UND_ERR_SOCKET',
        }),
      });

      expect(parseCalDAVError(error).code).toBe(
        CalendarEventImportDriverExceptionCode.SERVER_UNREACHABLE,
      );
    });

    it('keeps an HTTP-level axios error that is not a transport failure as UNKNOWN', () => {
      expect(
        parseCalDAVError(new AxiosError('Bad request', 'ERR_BAD_REQUEST')).code,
      ).toBe(CalendarEventImportDriverExceptionCode.UNKNOWN);
    });
  });

  it('falls back to UNKNOWN for unrecognised errors', () => {
    expectCode(
      'TLS handshake failed',
      CalendarEventImportDriverExceptionCode.UNKNOWN,
    );
  });

  it('forwards the original error message untouched', () => {
    expect(parseCalDAVError(new Error('Invalid auth method')).message).toBe(
      'Invalid auth method',
    );
  });
});
