import { detectCalendarStartDay } from '@/localization/utils/detection/detectCalendarStartDay';
import {
  getRelativeDateFilterStringified,
  type RelativeDateFilter,
} from 'twenty-shared/utils';

export const stringifyRelativeDateFilter = (
  relativeDateFilter: RelativeDateFilter,
) =>
  getRelativeDateFilterStringified({
    ...relativeDateFilter,
    firstDayOfTheWeek:
      relativeDateFilter.firstDayOfTheWeek ?? detectCalendarStartDay(),
  });
