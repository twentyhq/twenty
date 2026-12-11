import { STANDARD_ERROR_MESSAGE } from 'src/engine/constants/standard-error-message.constant';
import { CustomException } from 'src/utils/custom-exception';

export enum TimelineCalendarEventExceptionCode {
  CALENDAR_EVENT_DATE_MISSING = 'CALENDAR_EVENT_DATE_MISSING',
}

export class TimelineCalendarEventException extends CustomException<TimelineCalendarEventExceptionCode> {
  constructor({
    message,
    code,
  }: {
    message: string;
    code: TimelineCalendarEventExceptionCode;
  }) {
    super(message, code, { userFriendlyMessage: STANDARD_ERROR_MESSAGE });
  }
}
