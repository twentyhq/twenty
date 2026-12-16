import { truncatePieChartLabel } from '@ui/components/charts/internal/pie-chart/utils/truncatePieChartLabel';

describe('truncatePieChartLabel', () => {
  it('keeps a label that fits', () => {
    expect(
      truncatePieChartLabel({
        label: 'Qualified',
        labelWidth: 60,
        maxLabelWidth: 60,
      }),
    ).toBe('Qualified');
  });

  it('shortens a label that does not fit and ends it with an ellipsis', () => {
    expect(
      truncatePieChartLabel({
        label: 'Unqualified',
        labelWidth: 110,
        maxLabelWidth: 60,
      }),
    ).toBe('Unqua…');
  });

  it('falls back to an ellipsis when no character fits', () => {
    expect(
      truncatePieChartLabel({
        label: 'Unqualified',
        labelWidth: 110,
        maxLabelWidth: 5,
      }),
    ).toBe('…');
  });
});
