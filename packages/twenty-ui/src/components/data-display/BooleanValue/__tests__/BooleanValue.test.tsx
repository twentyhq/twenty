import { runComponentConformance } from '@test-utilities/conformance/runComponentConformance';
import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { BooleanValue } from '../BooleanValue';

runComponentConformance({
  name: 'BooleanValue',
  element: <BooleanValue value trueLabel="Yes" falseLabel="No" />,
  refInstanceOf: HTMLSpanElement,
});

it('shows the caller label for the value with a decorative icon', () => {
  const { rerender } = render(
    <BooleanValue value trueLabel="Yes" falseLabel="No" data-testid="value" />,
  );

  expect(screen.getByTestId('value')).toHaveTextContent('Yes');
  expect(screen.getByTestId('value').querySelector('svg')).toHaveAttribute(
    'aria-hidden',
    'true',
  );

  rerender(
    <BooleanValue
      value={false}
      trueLabel="Yes"
      falseLabel="No"
      data-testid="value"
    />,
  );

  expect(screen.getByTestId('value')).toHaveTextContent('No');
});

it('keeps its height but shows nothing for a missing value', () => {
  render(
    <BooleanValue
      value={null}
      trueLabel="Yes"
      falseLabel="No"
      data-testid="value"
    />,
  );

  expect(screen.getByTestId('value')).toBeEmptyDOMElement();
});

it('falls back to English labels', () => {
  render(<BooleanValue value={false} data-testid="value" />);

  expect(screen.getByTestId('value')).toHaveTextContent('False');
});
