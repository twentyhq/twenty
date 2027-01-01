import { useObjectMetadataItemById } from '@/object-metadata/hooks/useObjectMetadataItemById';
import { useDashboardChartConfiguration } from '@/page-layout/dashboard-filters/hooks/useDashboardChartConfiguration';
import { useDashboardChartFilterInput } from '@/page-layout/dashboard-filters/hooks/useDashboardChartFilterInput';
import { extractChartDataConfiguration } from '@/page-layout/widgets/graph/utils/extractChartDataConfiguration';
import {
  type BarChartConfiguration,
  type LineChartConfiguration,
  type PieChartConfiguration,
} from '~/generated-metadata/graphql';

export const useGraphChartQueryInput = <
  TConfiguration extends
    | BarChartConfiguration
    | LineChartConfiguration
    | PieChartConfiguration,
>({
  widgetId,
  objectMetadataItemId,
  configuration,
}: {
  widgetId: string;
  objectMetadataItemId: string;
  configuration: TConfiguration;
}) => {
  const { objectMetadataItem } = useObjectMetadataItemById({
    objectId: objectMetadataItemId,
  });

  const dashboardChartFilterInput = useDashboardChartFilterInput(widgetId);

  const dashboardChartConfiguration = useDashboardChartConfiguration({
    widgetId,
    objectMetadataId: objectMetadataItem.id,
    configuration,
  });

  return {
    objectMetadataItem,
    input: {
      objectMetadataId: objectMetadataItemId,
      ...dashboardChartFilterInput,
      configuration: extractChartDataConfiguration(dashboardChartConfiguration),
    },
  };
};
