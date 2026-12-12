import { runComponentConformance } from '@test-utilities/conformance/runComponentConformance';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { stubMeasuredLayout } from '@test-utilities/layout/stubMeasuredLayout';
import { expect, it } from 'vitest';

import { ThemeProvider } from '@ui/theme';

import { BarChart } from '../BarChart';

const DATA = [
  { quarter: 'Q1', newBusiness: 42, expansion: 12 },
  { quarter: 'Q2', newBusiness: 51, expansion: 18 },
];

const SERIES = [
  { key: 'newBusiness', label: 'New business' },
  { key: 'expansion', label: 'Expansion' },
];

runComponentConformance({
  name: 'BarChart',
  element: (
    <BarChart
      data={[{ quarter: 'Q1', revenue: 10 }]}
      categoryKey="quarter"
      series={[{ key: 'revenue' }]}
    />
  ),
  refInstanceOf: HTMLDivElement,
});

stubMeasuredLayout({ width: 800, height: 400 });

const isHiddenInLegend = (label: string) =>
  screen.getByText(label).closest('[data-hidden]') !== null;

it('toggles a series from the legend but keeps the last visible one', async () => {
  const user = userEvent.setup();

  render(
    <ThemeProvider colorScheme="light">
      <BarChart data={DATA} categoryKey="quarter" series={SERIES} />
    </ThemeProvider>,
  );

  await user.click(screen.getByText('Expansion'));
  expect(isHiddenInLegend('Expansion')).toBe(true);

  await user.click(screen.getByText('New business'));
  expect(isHiddenInLegend('New business')).toBe(false);

  await user.click(screen.getByText('Expansion'));
  expect(isHiddenInLegend('Expansion')).toBe(false);
});

it('ignores legend clicks when the legend is not interactive', async () => {
  const user = userEvent.setup();

  render(
    <ThemeProvider colorScheme="light">
      <BarChart
        data={DATA}
        categoryKey="quarter"
        series={SERIES}
        isLegendInteractive={false}
      />
    </ThemeProvider>,
  );

  await user.click(screen.getByText('Expansion'));

  expect(isHiddenInLegend('Expansion')).toBe(false);
});

it('falls back to the series key when a series has no label', () => {
  render(
    <ThemeProvider colorScheme="light">
      <BarChart
        data={DATA}
        categoryKey="quarter"
        series={[{ key: 'newBusiness' }, { key: 'expansion' }]}
      />
    </ThemeProvider>,
  );

  expect(screen.getByText('newBusiness')).toBeInTheDocument();
});
