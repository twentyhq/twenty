import { createDateTimeFormat } from 'src/front-components/utils/create-date-time-format.util';

const RESET_DATE_FORMAT_OPTIONS: Intl.DateTimeFormatOptions = {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
};

export const formatFreeCallRecordingResetDate = ({
  resetsAt,
  locale,
}: {
  resetsAt: string;
  locale: string | undefined;
}): string =>
  createDateTimeFormat({
    locale,
    formatOptions: RESET_DATE_FORMAT_OPTIONS,
  }).format(new Date(resetsAt));
