import { runComponentConformance } from '@test-utilities/conformance/runComponentConformance';
import { stubMeasuredLayout } from '@test-utilities/layout/stubMeasuredLayout';
import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { ThemeProvider } from '@ui/theme';

import { PieChart } from '../PieChart';

runComponentConformance({
  name: 'PieChart',
  element: <PieChart data={[{ category: 'Won', value: 5 }]} />,
  refInstanceOf: HTMLDivElement,
});

stubMeasuredLayout({ width: 480, height: 320 });

it('lists every category in the legend', () => {
  render(
    <ThemeProvider colorScheme="light">
      <PieChart
        data={[
          { category: 'Won', value: 5 },
          { category: 'Lost', value: 3 },
        ]}
      />
    </ThemeProvider>,
  );

  expect(screen.getByText('Won')).toBeInTheDocument();
  expect(screen.getByText('Lost')).toBeInTheDocument();
});

it('hides the legend when asked', () => {
  render(
    <ThemeProvider colorScheme="light">
      <PieChart data={[{ category: 'Won', value: 5 }]} showLegend={false} />
    </ThemeProvider>,
  );

  expect(screen.queryByText('Won')).not.toBeInTheDocument();
});

it('shows the center metric', () => {
  render(
    <ThemeProvider colorScheme="light">
      <PieChart
        data={[{ category: 'Won', value: 5 }]}
        centerValue="5"
        centerLabel="Deals"
      />
    </ThemeProvider>,
  );

  expect(screen.getByText('Deals')).toBeInTheDocument();
});
