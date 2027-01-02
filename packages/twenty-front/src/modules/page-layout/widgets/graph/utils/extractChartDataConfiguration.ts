type ChartStyleConfiguration = {
  displayDataLabel?: unknown;
  displayLegend?: unknown;
  displayCategoryLabel?: unknown;
  showCenterMetric?: unknown;
  axisNameDisplay?: unknown;
  description?: unknown;
  color?: unknown;
};

// Style changes must not change the query variables, or the chart refetches
export const extractChartDataConfiguration = <
  TConfiguration extends ChartStyleConfiguration,
>(
  configuration: TConfiguration,
): Omit<TConfiguration, keyof ChartStyleConfiguration> => {
  const {
    displayDataLabel: _displayDataLabel,
    displayLegend: _displayLegend,
    displayCategoryLabel: _displayCategoryLabel,
    showCenterMetric: _showCenterMetric,
    axisNameDisplay: _axisNameDisplay,
    description: _description,
    color: _color,
    ...dataConfiguration
  } = configuration;

  return dataConfiguration;
};
