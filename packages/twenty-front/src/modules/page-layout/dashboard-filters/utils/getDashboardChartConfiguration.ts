import { type ChartFilter, type ChartRecordFilter } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';

export const getDashboardChartConfiguration = <
  TChartConfiguration extends {
    filter?: ChartFilter | null;
    timezone?: string | null;
    firstDayOfTheWeek?: number | null;
  },
>({
  configuration,
  timezone,
  firstDayOfTheWeek,
  dashboardRecordFilters,
}: {
  configuration: TChartConfiguration;
  timezone: string | null | undefined;
  firstDayOfTheWeek: number | null | undefined;
  dashboardRecordFilters: ChartRecordFilter[];
}): TChartConfiguration => {
  if (!isNonEmptyArray(dashboardRecordFilters)) {
    return { ...configuration, timezone, firstDayOfTheWeek };
  }

  return {
    ...configuration,
    timezone,
    firstDayOfTheWeek,
    filter: {
      ...configuration.filter,
      recordFilters: [
        ...(configuration.filter?.recordFilters ?? []),
        ...dashboardRecordFilters,
      ],
    },
  };
};
