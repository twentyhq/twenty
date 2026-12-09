import { instantFilterValueSchema } from 'twenty-shared/utils';

// Same rule as the server's default value validation: only an instant boundary is a date-time
export const getDashboardDateFilterType = (value: string) =>
  instantFilterValueSchema.safeParse(value).success ? 'DATE_TIME' : 'DATE';
