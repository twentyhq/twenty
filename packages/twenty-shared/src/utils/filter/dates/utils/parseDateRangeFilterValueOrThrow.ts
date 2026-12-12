import { dateRangeFilterValueSchema } from '@/utils/filter/utils/validation-schemas/dateRangeFilterValueSchema';

export const parseDateRangeFilterValueOrThrow = (value: string) => {
  const dateRange = dateRangeFilterValueSchema.safeParse(value);

  if (!dateRange.success) {
    throw new Error(`Cannot parse date range filter : "${value}"`);
  }

  return dateRange.data;
};
