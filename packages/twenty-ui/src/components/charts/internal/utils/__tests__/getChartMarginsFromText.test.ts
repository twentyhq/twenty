import { COMMON_CHART_CONSTANTS } from '@ui/components/charts/internal/constants/CommonChartConstants';
import { TEXT_MARGIN_EXTRAS } from '@ui/components/charts/internal/constants/TextMarginExtras';
import { TEXT_MARGIN_LIMITS } from '@ui/components/charts/internal/constants/TextMarginLimits';
import { getChartMarginsFromText } from '@ui/components/charts/internal/utils/getChartMarginsFromText';

describe('getChartMarginsFromText', () => {
  it('clamps margins when labels are very large', () => {
    const longLabel = 'X'.repeat(200);

    const result = getChartMarginsFromText({
      tickFontSize: 12,
      legendFontSize: 12,
      bottomTickLabels: [longLabel],
      leftTickLabels: [longLabel],
      xAxisLabel: 'x',
      yAxisLabel: 'y',
      tickRotation: COMMON_CHART_CONSTANTS.NO_ROTATION_ANGLE,
      bottomLegendOffset: 1000,
    });

    expect(result.bottom).toBe(TEXT_MARGIN_LIMITS.max.bottom);
    expect(result.left).toBe(TEXT_MARGIN_LIMITS.max.left);
    expect(result.top).toBe(18);
    expect(result.right).toBe(18);
  });

  it('clamps right margin when rightTickLabels are very long', () => {
    const longLabel = 'X'.repeat(200);

    const result = getChartMarginsFromText({
      tickFontSize: 12,
      legendFontSize: 12,
      bottomTickLabels: ['a'],
      leftTickLabels: ['b'],
      rightTickLabels: [longLabel],
      xAxisLabel: 'x',
      yAxisLabel: 'y',
      tickRotation: COMMON_CHART_CONSTANTS.NO_ROTATION_ANGLE,
      bottomLegendOffset: 0,
    });

    expect(result.right).toBe(TEXT_MARGIN_LIMITS.max.right);
  });

  it('increases right margin when rightTickLabels are provided', () => {
    const topRightBase = Math.ceil(12 * 1.5);

    const result = getChartMarginsFromText({
      tickFontSize: 12,
      legendFontSize: 12,
      bottomTickLabels: ['a'],
      leftTickLabels: ['b'],
      rightTickLabels: ['$10,000'],
      xAxisLabel: 'x',
      yAxisLabel: 'y',
      tickRotation: COMMON_CHART_CONSTANTS.NO_ROTATION_ANGLE,
      bottomLegendOffset: 0,
    });

    expect(result.right).toBeGreaterThan(topRightBase);
  });

  it('uses bottom legend offset when it exceeds tick and label blocks', () => {
    const bottomLegendOffset = 100;
    const result = getChartMarginsFromText({
      tickFontSize: 10,
      legendFontSize: 10,
      bottomTickLabels: ['a'],
      leftTickLabels: ['b'],
      xAxisLabel: 'x',
      yAxisLabel: 'y',
      tickRotation: COMMON_CHART_CONSTANTS.NO_ROTATION_ANGLE,
      bottomLegendOffset,
    });

    const expectedBottom = Math.ceil(
      bottomLegendOffset + 10 + TEXT_MARGIN_EXTRAS.tickPaddingExtra,
    );

    expect(result.bottom).toBe(expectedBottom);
  });
});
