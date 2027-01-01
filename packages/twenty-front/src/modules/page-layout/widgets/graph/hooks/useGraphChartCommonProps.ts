import { fieldMetadataItemByIdMapSelector } from '@/object-metadata/states/fieldMetadataItemByIdMapSelector';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useDashboardWidgetRecordFilters } from '@/page-layout/dashboard-filters/hooks/useDashboardWidgetRecordFilters';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { type RawDimensionValue } from '@/page-layout/widgets/graph/types/RawDimensionValue';
import { buildChartDrilldownQueryParams } from '@/page-layout/widgets/graph/utils/buildChartDrilldownQueryParams';
import { getChartValueFormatOptions } from '@/page-layout/widgets/graph/utils/getChartValueFormatOptions';
import { isFilteredViewRedirectionSupported } from '@/page-layout/widgets/graph/utils/isFilteredViewRedirectionSupported';
import { normalizeChartConfigurationFields } from '@/page-layout/widgets/graph/utils/normalizeChartConfigurationFields';
import { useUserFirstDayOfTheWeek } from '@/ui/input/components/internal/date/hooks/useUserFirstDayOfTheWeek';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { indexViewIdFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/indexViewIdFromObjectMetadataItemFamilySelector';
import { useNavigate } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';
import {
  type BarChartConfiguration,
  type LineChartConfiguration,
  type PieChartConfiguration,
} from '~/generated-metadata/graphql';

export const useGraphChartCommonProps = ({
  widgetId,
  objectMetadataItem,
  configuration,
  formattedToRawLookup,
}: {
  widgetId: string;
  objectMetadataItem: EnrichedObjectMetadataItem;
  configuration:
    | BarChartConfiguration
    | LineChartConfiguration
    | PieChartConfiguration;
  formattedToRawLookup: Map<string, RawDimensionValue>;
}) => {
  const navigate = useNavigate();
  const { userTimezone } = useUserTimezone();
  const { userFirstDayOfTheWeek } = useUserFirstDayOfTheWeek();
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const fieldMetadataItemByIdMap = useAtomStateValue(
    fieldMetadataItemByIdMapSelector,
  );
  const indexViewId = useAtomFamilySelectorValue(
    indexViewIdFromObjectMetadataItemFamilySelector,
    { objectMetadataItemId: objectMetadataItem.id },
  );
  const dashboardRecordFilters = useDashboardWidgetRecordFilters({
    widgetId,
    objectMetadataId: objectMetadataItem.id,
  });

  const { groupByFieldMetadataId } =
    normalizeChartConfigurationFields(configuration);

  const canRedirectToFilteredView = isFilteredViewRedirectionSupported(
    objectMetadataItem.fields.find(
      (field) => field.id === groupByFieldMetadataId,
    ),
  );

  const { decimals, displayType } = getChartValueFormatOptions({
    aggregateOperation: configuration.aggregateOperation,
    aggregateFieldMetadataId: configuration.aggregateFieldMetadataId,
    fieldMetadataItems: objectMetadataItem.fields,
    numberFormat: configuration.numberFormat,
  });

  const handleCategoryClick = (category: string) => {
    const queryParams = buildChartDrilldownQueryParams({
      objectMetadataItem,
      fieldMetadataItemByIdMap,
      configuration,
      dashboardRecordFilters,
      clickedData: {
        primaryBucketRawValue: formattedToRawLookup.get(category) ?? null,
      },
      viewId: indexViewId,
      timezone: userTimezone,
      firstDayOfTheWeek: userFirstDayOfTheWeek,
    });

    navigate(
      getAppPath(
        AppPath.RecordIndexPage,
        { objectNamePlural: objectMetadataItem.namePlural },
        Object.fromEntries(queryParams),
      ),
    );
  };

  return {
    dashboardRecordFilters,
    commonChartProps: {
      isLegendInteractive: !isPageLayoutInEditMode,
      decimals,
      displayType,
      onCategoryClick:
        isPageLayoutInEditMode || !canRedirectToFilteredView
          ? undefined
          : handleCategoryClick,
    },
  };
};
