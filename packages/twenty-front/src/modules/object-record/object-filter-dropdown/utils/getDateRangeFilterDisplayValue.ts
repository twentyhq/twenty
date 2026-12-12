import { formatZonedDateTimeDatePart } from '@/localization/utils/formatZonedDateTimeDatePart';
import { dateRangeFilterValueSchema } from 'twenty-shared/utils';
import { type WorkspaceMemberDateFormatEnum } from '~/generated-metadata/graphql';

export const getDateRangeFilterDisplayValue = ({
  value,
  timeZone,
  dateFormat,
}: {
  value: string | undefined;
  timeZone: string;
  dateFormat: WorkspaceMemberDateFormatEnum;
}): string => {
  const dateRange = dateRangeFilterValueSchema.safeParse(value ?? '');

  if (!dateRange.success) {
    return '';
  }

  const [startDisplayValue, endDisplayValue] = [
    dateRange.data.start,
    dateRange.data.end,
  ].map((day) =>
    formatZonedDateTimeDatePart(day.toZonedDateTime(timeZone), dateFormat),
  );

  return `${startDisplayValue} – ${endDisplayValue}`;
};
