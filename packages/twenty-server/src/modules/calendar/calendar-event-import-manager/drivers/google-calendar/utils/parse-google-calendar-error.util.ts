import { isNonEmptyString, isObject, isString } from '@sniptt/guards';
import { type GaxiosError } from 'gaxios';

import {
  CalendarEventImportDriverException,
  CalendarEventImportDriverExceptionCode,
} from 'src/modules/calendar/calendar-event-import-manager/drivers/exceptions/calendar-event-import-driver.exception';

type GoogleCalendarErrorResponseData = {
  error?:
    | string
    | {
        message?: string;
        errors?: { reason?: string; message?: string }[];
      };
  error_description?: string;
};

export const parseGoogleCalendarError = (
  error: GaxiosError<GoogleCalendarErrorResponseData>,
): CalendarEventImportDriverException => {
  const code = error.response?.status;
  const responseError = error.response?.data?.error;
  const apiError = isObject(responseError) ? responseError : undefined;
  const firstApiErrorDetail = apiError?.errors?.[0];

  const reason =
    firstApiErrorDetail?.reason ??
    (isString(responseError) ? responseError : '');

  const message =
    [
      firstApiErrorDetail?.message,
      apiError?.message,
      error.response?.data?.error_description,
      error.message,
    ].find(isNonEmptyString) ?? '';

  const options = { cause: error };

  if (code === 400) {
    if (reason === 'invalid_grant') {
      return new CalendarEventImportDriverException(
        message,
        CalendarEventImportDriverExceptionCode.INSUFFICIENT_PERMISSIONS,
        options,
      );
    }

    if (reason !== 'failedPrecondition') {
      return new CalendarEventImportDriverException(
        message,
        CalendarEventImportDriverExceptionCode.UNKNOWN,
        options,
      );
    }
  }

  if (
    code === 403 &&
    (reason === 'notACalendarUser' ||
      message.includes('The user must be signed up for Google Calendar'))
  ) {
    return new CalendarEventImportDriverException(
      message,
      CalendarEventImportDriverExceptionCode.INSUFFICIENT_PERMISSIONS,
      options,
    );
  }

  if (code === 404) {
    return new CalendarEventImportDriverException(
      message,
      CalendarEventImportDriverExceptionCode.NOT_FOUND,
      options,
    );
  }

  return new CalendarEventImportDriverException(
    message,
    CalendarEventImportDriverExceptionCode.TEMPORARY_ERROR,
    options,
  );
};
