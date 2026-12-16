import { type ChartFilter, type ChartRecordFilter } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';

export const getDashboardChartConfiguration = <
  TChartConfiguration extends {
    filter?: ChartFilter | null;
    timezone?: string | null;
  },
>({
  configuration,
  timezone,
  dashboardRecordFilters,
}: {
  configuration: TChartConfiguration;
  timezone: string | null | undefined;
  dashboardRecordFilters: ChartRecordFilter[];
}): TChartConfiguration => {
  if (!isNonEmptyArray(dashboardRecordFilters)) {
    return { ...configuration, timezone };
  }

  return {
    ...configuration,
    timezone,
    filter: {
      ...configuration.filter,
      recordFilters: [
        ...(configuration.filter?.recordFilters ?? []),
        ...dashboardRecordFilters,
      ],
    },
  };
};
