import { WidgetConfigurationType } from '~/generated-metadata/graphql';

export const isDashboardDateFilterChart = (
  configurationType: WidgetConfigurationType,
) =>
  configurationType === WidgetConfigurationType.BAR_CHART ||
  configurationType === WidgetConfigurationType.LINE_CHART ||
  configurationType === WidgetConfigurationType.PIE_CHART;
