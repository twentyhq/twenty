import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { getDraftDashboardFilterRulesForChart } from '@/page-layout/dashboard-filters/utils/getDraftDashboardFilterRulesForChart';
import { getDraftPageLayoutFilters } from '@/page-layout/dashboard-filters/utils/getDraftPageLayoutFilters';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { useLayoutRenderingContext } from '@/ui/layout/contexts/LayoutRenderingContext';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { useMemo } from 'react';
import { type ChartFilter } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { FeatureFlagKey, PageLayoutType } from '~/generated-metadata/graphql';

export const useDashboardChartConfiguration = <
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
  fieldMetadataItems: Pick<FieldMetadataItem, 'id' | 'isActive' | 'type'>[];
  configuration: TChartConfiguration;
}): TChartConfiguration => {
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const isDashboardFiltersEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_DASHBOARD_FILTERS_ENABLED,
  );
  const { layoutType } = useLayoutRenderingContext();
  const { userTimezone } = useUserTimezone();
  const shouldUseViewerTimezone =
    isDashboardFiltersEnabled &&
    (layoutType === PageLayoutType.DASHBOARD ||
      layoutType === PageLayoutType.STANDALONE_PAGE);
  const pageLayoutDraft = useAtomComponentStateValue(
    pageLayoutDraftComponentState,
  );

  return useMemo(() => {
    if (!shouldUseViewerTimezone) {
      return configuration;
    }

    const viewerConfiguration = { ...configuration, timezone: userTimezone };

    if (!isPageLayoutInEditMode || !isDefined(widgetId)) {
      return viewerConfiguration;
    }

    const draftDashboardFilterRules = getDraftDashboardFilterRulesForChart({
      widgetId,
      timeZone: userTimezone,
      draftPageLayoutFilters: getDraftPageLayoutFilters(pageLayoutDraft),
      fieldMetadataItems,
    });

    if (!isNonEmptyArray(draftDashboardFilterRules)) {
      return viewerConfiguration;
    }

    return {
      ...viewerConfiguration,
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
    isPageLayoutInEditMode,
    pageLayoutDraft,
    shouldUseViewerTimezone,
    userTimezone,
    widgetId,
  ]);
};
