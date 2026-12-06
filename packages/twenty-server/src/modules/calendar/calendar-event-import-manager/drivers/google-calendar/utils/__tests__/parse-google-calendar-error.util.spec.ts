import { type GaxiosError } from 'gaxios';

import { CalendarEventImportDriverExceptionCode } from 'src/modules/calendar/calendar-event-import-manager/drivers/exceptions/calendar-event-import-driver.exception';
import { parseGoogleCalendarError } from 'src/modules/calendar/calendar-event-import-manager/drivers/google-calendar/utils/parse-google-calendar-error.util';

const gaxiosErrorWithResponse = (
  status: number,
  data: unknown,
  message = 'Request failed',
) => ({ message, response: { status, data } }) as GaxiosError;

describe('parseGoogleCalendarError', () => {
  it('maps an OAuth invalid_grant to INSUFFICIENT_PERMISSIONS with its description', () => {
    const error = gaxiosErrorWithResponse(400, {
      error: 'invalid_grant',
      error_description: 'Token has been expired or revoked.',
    });

    const exception = parseGoogleCalendarError(error);

    expect(exception.code).toBe(
      CalendarEventImportDriverExceptionCode.INSUFFICIENT_PERMISSIONS,
    );
    expect(exception.message).toBe('Token has been expired or revoked.');
    expect(exception.cause).toBe(error);
  });

  it('reads the reason and message from the Calendar API errors array', () => {
    const exception = parseGoogleCalendarError(
      gaxiosErrorWithResponse(403, {
        error: {
          code: 403,
          message: 'top-level message',
          errors: [
            { reason: 'notACalendarUser', message: 'Not a calendar user' },
          ],
        },
      }),
    );

    expect(exception.code).toBe(
      CalendarEventImportDriverExceptionCode.INSUFFICIENT_PERMISSIONS,
    );
    expect(exception.message).toBe('Not a calendar user');
  });

  it('uses the message of an API error object that has no errors array', () => {
    const exception = parseGoogleCalendarError(
      gaxiosErrorWithResponse(400, {
        error: {
          code: 400,
          message: 'Invalid request',
          status: 'INVALID_ARGUMENT',
        },
      }),
    );

    expect(exception.code).toBe(CalendarEventImportDriverExceptionCode.UNKNOWN);
    expect(exception.message).toBe('Invalid request');
  });

  it('falls back to the error message when the response carries no details', () => {
    const exception = parseGoogleCalendarError(
      gaxiosErrorWithResponse(400, {}, 'Bad Request'),
    );

    expect(exception.code).toBe(CalendarEventImportDriverExceptionCode.UNKNOWN);
    expect(exception.message).toBe('Bad Request');
  });

  it('maps a 404 to NOT_FOUND', () => {
    expect(
      parseGoogleCalendarError(gaxiosErrorWithResponse(404, {})).code,
    ).toBe(CalendarEventImportDriverExceptionCode.NOT_FOUND);
  });

  it('maps a server error to TEMPORARY_ERROR', () => {
    expect(
      parseGoogleCalendarError(
        gaxiosErrorWithResponse(503, {
          error: {
            errors: [{ reason: 'backendError', message: 'Backend Error' }],
          },
        }),
      ).code,
    ).toBe(CalendarEventImportDriverExceptionCode.TEMPORARY_ERROR);
  });
});
