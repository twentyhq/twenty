import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { getDraftDashboardFilterRulesForChart } from '@/page-layout/dashboard-filters/utils/getDraftDashboardFilterRulesForChart';
import { getDraftPageLayoutFilters } from '@/page-layout/dashboard-filters/utils/getDraftPageLayoutFilters';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { useMemo } from 'react';
import { type ChartFilter } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const useChartConfigurationWithDraftDashboardFilters = <
  TChartConfiguration extends {
    filter?: ChartFilter | null;
    timezone?: string | null;
  },
>({
  widgetId,
  fieldMetadataItems,
  configuration,
}: {
  widgetId?: string;
  fieldMetadataItems: FieldMetadataItem[];
  configuration: TChartConfiguration;
}): TChartConfiguration => {
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const isDashboardFiltersEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_DASHBOARD_FILTERS_ENABLED,
  );
  const pageLayoutDraft = useAtomComponentStateValue(
    pageLayoutDraftComponentState,
  );

  return useMemo(() => {
    if (
      !isPageLayoutInEditMode ||
      !isDashboardFiltersEnabled ||
      !isDefined(widgetId)
    ) {
      return configuration;
    }

    const draftDashboardFilterRules = getDraftDashboardFilterRulesForChart({
      widgetId,
      timeZone: configuration.timezone ?? 'UTC',
      draftPageLayoutFilters: getDraftPageLayoutFilters(pageLayoutDraft),
      fieldMetadataItems,
    });

    if (!isNonEmptyArray(draftDashboardFilterRules)) {
      return configuration;
    }

    return {
      ...configuration,
      filter: {
        ...configuration.filter,
        recordFilters: [
          ...(configuration.filter?.recordFilters ?? []),
          ...draftDashboardFilterRules,
        ],
      },
    };
  }, [
    configuration,
    fieldMetadataItems,
    isDashboardFiltersEnabled,
    isPageLayoutInEditMode,
    pageLayoutDraft,
    widgetId,
  ]);
};
