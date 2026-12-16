import { getPieChartLabelLayout } from '@ui/components/charts/internal/pie-chart/utils/getPieChartLabelLayout';

describe('getPieChartLabelLayout', () => {
  it('sizes the side margins to the widest label', () => {
    const { margin } = getPieChartLabelLayout({
      labelWidths: [20, 50],
      plotWidth: 400,
      plotHeight: 400,
    });

    expect(margin).toEqual({ top: 40, right: 80, bottom: 40, left: 80 });
  });

  it('caps the side margins so the ring keeps 40% of the width', () => {
    const { margin } = getPieChartLabelLayout({
      labelWidths: [200],
      plotWidth: 300,
      plotHeight: 300,
    });

    expect(margin.left).toBe(90);
    expect(margin.right).toBe(90);
  });

  it('gives a label beside the ring less room than one above it', () => {
    const { getMaxLabelWidth } = getPieChartLabelLayout({
      labelWidths: [200],
      plotWidth: 300,
      plotHeight: 300,
    });

    expect(getMaxLabelWidth(Math.PI / 2)).toBe(60);
    expect(getMaxLabelWidth(0)).toBe(130);
  });
});
