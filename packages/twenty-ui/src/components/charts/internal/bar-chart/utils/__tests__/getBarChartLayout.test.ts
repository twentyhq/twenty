import { TEXT_MARGIN_LIMITS } from '@ui/components/charts/internal/constants/TextMarginLimits';
import { getBarChartLayout } from '@ui/components/charts/internal/bar-chart/utils/getBarChartLayout';
import { type ChartAxisTheme } from '@ui/components/charts/internal/types/ChartAxisTheme';
import { computeLeftAxisTitleWidth } from '@ui/components/charts/internal/utils/computeLeftAxisTitleWidth';
import { computeMaxLabelLengthForMargin } from '@ui/components/charts/internal/utils/computeMaxLabelLengthForMargin';
import { type BarChartDatum } from '@ui/components/charts/internal/bar-chart/types/BarChartDatum';

describe('getBarChartLayout', () => {
  const defaultAxisTheme: ChartAxisTheme = {
    ticks: { text: { fontSize: 11 } },
    legend: { text: { fontSize: 11 } },
  };

  const formatValue = (value: number) => String(value);

  const defaultData: BarChartDatum[] = [
    { category: 'A', value: 10 },
    { category: 'B', value: 20 },
    { category: 'C', value: 30 },
  ];

  const baseParams = {
    axisTheme: defaultAxisTheme,
    chartWidth: 500,
    chartHeight: 300,
    data: defaultData,
    indexBy: 'category',
    xAxisLabel: 'Categories',
    yAxisLabel: 'Values',
    formatValue,
    effectiveMinimumValue: 0,
    effectiveMaximumValue: 30,
  };

  describe('vertical layout', () => {
    it('produces correct axis configurations', () => {
      const result = getBarChartLayout({
        ...baseParams,
        layout: 'vertical',
      });

      expect(result.axisBottomConfiguration).toBeDefined();
      expect(result.axisLeftConfiguration).toBeDefined();
      expect(result.valueTickValues).toBeDefined();
      expect(result.valueDomain).toBeDefined();
    });

    it('returns margins within TEXT_MARGIN_LIMITS bounds', () => {
      const result = getBarChartLayout({
        ...baseParams,
        layout: 'vertical',
      });

      expect(result.margins.top).toBeGreaterThanOrEqual(
        TEXT_MARGIN_LIMITS.min.top,
      );
      expect(result.margins.top).toBeLessThanOrEqual(
        TEXT_MARGIN_LIMITS.max.top,
      );
      expect(result.margins.right).toBeGreaterThanOrEqual(
        TEXT_MARGIN_LIMITS.min.right,
      );
      expect(result.margins.right).toBeLessThanOrEqual(
        TEXT_MARGIN_LIMITS.max.right,
      );
      expect(result.margins.bottom).toBeGreaterThanOrEqual(
        TEXT_MARGIN_LIMITS.min.bottom,
      );
      expect(result.margins.bottom).toBeLessThanOrEqual(
        TEXT_MARGIN_LIMITS.max.bottom,
      );
      expect(result.margins.left).toBeGreaterThanOrEqual(
        TEXT_MARGIN_LIMITS.min.left,
      );
      expect(result.margins.left).toBeLessThanOrEqual(
        TEXT_MARGIN_LIMITS.max.left,
      );
    });
  });

  describe('horizontal layout', () => {
    it('produces correct axis configurations', () => {
      const result = getBarChartLayout({
        ...baseParams,
        layout: 'horizontal',
      });

      expect(result.axisBottomConfiguration).toBeDefined();
      expect(result.axisLeftConfiguration).toBeDefined();
      expect(result.valueTickValues).toBeDefined();
      expect(result.valueDomain).toBeDefined();
    });

    it('returns margins within TEXT_MARGIN_LIMITS bounds', () => {
      const result = getBarChartLayout({
        ...baseParams,
        layout: 'horizontal',
      });

      expect(result.margins.top).toBeGreaterThanOrEqual(
        TEXT_MARGIN_LIMITS.min.top,
      );
      expect(result.margins.top).toBeLessThanOrEqual(
        TEXT_MARGIN_LIMITS.max.top,
      );
      expect(result.margins.right).toBeGreaterThanOrEqual(
        TEXT_MARGIN_LIMITS.min.right,
      );
      expect(result.margins.right).toBeLessThanOrEqual(
        TEXT_MARGIN_LIMITS.max.right,
      );
      expect(result.margins.bottom).toBeGreaterThanOrEqual(
        TEXT_MARGIN_LIMITS.min.bottom,
      );
      expect(result.margins.bottom).toBeLessThanOrEqual(
        TEXT_MARGIN_LIMITS.max.bottom,
      );
      expect(result.margins.left).toBeGreaterThanOrEqual(
        TEXT_MARGIN_LIMITS.min.left,
      );
      expect(result.margins.left).toBeLessThanOrEqual(
        TEXT_MARGIN_LIMITS.max.left,
      );
    });

    it('widens the left margin to fit long category labels instead of truncating them to the minimum', () => {
      const longLabel = 'Achraf Benjelloun';

      const result = getBarChartLayout({
        ...baseParams,
        layout: 'horizontal',
        xAxisLabel: undefined,
        yAxisLabel: undefined,
        data: [{ category: longLabel, value: 10 }],
      });

      expect(result.margins.left).toBeGreaterThan(75);
      expect(result.margins.left).toBeLessThanOrEqual(
        TEXT_MARGIN_LIMITS.max.left,
      );
      expect(result.axisLeftConfiguration.format(longLabel)).toBe(longLabel);
    });

    it('caps the left margin and still truncates labels that exceed the maximum margin', () => {
      const veryLongLabel = 'A'.repeat(40);

      const result = getBarChartLayout({
        ...baseParams,
        layout: 'horizontal',
        xAxisLabel: undefined,
        yAxisLabel: undefined,
        data: [{ category: veryLongLabel, value: 10 }],
      });

      expect(result.margins.left).toBe(TEXT_MARGIN_LIMITS.max.left);
      expect(result.axisLeftConfiguration.format(veryLongLabel)).toMatch(
        /\.\.\.$/,
      );
      expect(
        result.axisLeftConfiguration.format(veryLongLabel).length,
      ).toBeLessThan(veryLongLabel.length);
    });

    it('keeps capped labels clear of the Y-axis title sharing the left margin', () => {
      const veryLongLabel = 'A'.repeat(40);

      const buildLayout = (yAxisLabel: string | undefined) =>
        getBarChartLayout({
          ...baseParams,
          layout: 'horizontal',
          xAxisLabel: undefined,
          yAxisLabel,
          data: [{ category: veryLongLabel, value: 10 }],
        });

      const withoutTitle = buildLayout(undefined);
      const withTitle = buildLayout('Company');

      expect(withTitle.margins.left).toBe(TEXT_MARGIN_LIMITS.max.left);

      const renderedWithoutTitle =
        withoutTitle.axisLeftConfiguration.format(veryLongLabel);
      const renderedWithTitle =
        withTitle.axisLeftConfiguration.format(veryLongLabel);

      expect(renderedWithTitle.length).toBeLessThan(
        renderedWithoutTitle.length,
      );
      expect(
        computeMaxLabelLengthForMargin({
          marginSize: withTitle.margins.left,
          axisFontSize: 11,
          axisTitleWidth: computeLeftAxisTitleWidth({
            yAxisLabel: 'Company',
            legendFontSize: 11,
          }),
        }),
      ).toBe(renderedWithTitle.length);
    });

    it('keeps explicit range bounds as value domain', () => {
      const result = getBarChartLayout({
        ...baseParams,
        chartWidth: 280,
        layout: 'horizontal',
        effectiveMinimumValue: 0,
        effectiveMaximumValue: 10,
        hasExplicitRangeBounds: true,
      });

      expect(result.valueDomain).toEqual({ min: 0, max: 10 });
      expect(result.valueTickValues[0]).toBe(0);
      expect(result.valueTickValues[result.valueTickValues.length - 1]).toBe(
        10,
      );
    });
  });

  describe('edge cases', () => {
    it('handles empty data array', () => {
      const result = getBarChartLayout({
        ...baseParams,
        layout: 'vertical',
        data: [],
      });

      expect(result.margins).toBeDefined();
      expect(result.axisBottomConfiguration).toBeDefined();
      expect(result.axisLeftConfiguration).toBeDefined();
    });

    it('handles large value ranges with negative min and positive max', () => {
      const result = getBarChartLayout({
        ...baseParams,
        layout: 'vertical',
        effectiveMinimumValue: -1000,
        effectiveMaximumValue: 5000,
      });

      expect(result.valueDomain.min).toBeLessThanOrEqual(-1000);
      expect(result.valueDomain.max).toBeGreaterThanOrEqual(5000);
      expect(result.valueTickValues.length).toBeGreaterThan(0);
    });

    it('handles single data point', () => {
      const result = getBarChartLayout({
        ...baseParams,
        layout: 'vertical',
        data: [{ category: 'Single', value: 50 }],
      });

      expect(result.margins).toBeDefined();
      expect(result.valueTickValues.length).toBeGreaterThan(0);
    });

    it('handles missing axis labels', () => {
      const result = getBarChartLayout({
        ...baseParams,
        layout: 'vertical',
        xAxisLabel: undefined,
        yAxisLabel: undefined,
      });

      expect(result.margins).toBeDefined();
      expect(result.axisBottomConfiguration).toBeDefined();
      expect(result.axisLeftConfiguration).toBeDefined();
    });
  });
});
