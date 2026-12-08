import { type ChartFilter, type ChartRecordFilter } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';

export const getDashboardChartConfiguration = <
  TChartConfiguration extends {
    filter?: ChartFilter | null;
    timezone?: string | null;
  },
>({
  configuration,
  timeZone,
  dashboardRecordFilters,
}: {
  configuration: TChartConfiguration;
  timeZone: string;
  dashboardRecordFilters: ChartRecordFilter[];
}): TChartConfiguration => {
  const viewerConfiguration = { ...configuration, timezone: timeZone };

  if (!isNonEmptyArray(dashboardRecordFilters)) {
    return viewerConfiguration;
  }

  return {
    ...viewerConfiguration,
    filter: {
      ...configuration.filter,
      recordFilters: [
        ...(configuration.filter?.recordFilters ?? []),
        ...dashboardRecordFilters,
      ],
    },
  };
};
