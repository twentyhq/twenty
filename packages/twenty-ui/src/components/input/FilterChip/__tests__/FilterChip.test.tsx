import { render, screen, within } from '@testing-library/react';

import { runComponentConformance } from '@test-utilities/conformance/runComponentConformance';

import { IconX } from '@ui/icon';

import { FilterChip } from '../FilterChip';
import styles from '../FilterChip.module.scss';

runComponentConformance({
  name: 'FilterChip',
  element: <FilterChip.Root aria-label="ARR filter" />,
  refInstanceOf: HTMLDivElement,
  ownClassName: styles.chip,
});

describe('FilterChip', () => {
  it('renders each segment as a small gray ghost button in one group', () => {
    render(
      <FilterChip.Root aria-label="ARR filter">
        <FilterChip.Property>ARR</FilterChip.Property>
        <FilterChip.Operator>≥</FilterChip.Operator>
        <FilterChip.Value>$1,000,000</FilterChip.Value>
        <FilterChip.Action aria-label="Remove filter">
          <IconX />
        </FilterChip.Action>
      </FilterChip.Root>,
    );

    const group = screen.getByRole('group', { name: 'ARR filter' });
    const buttons = within(group).getAllByRole('button');

    expect(buttons.map((button) => button.textContent)).toEqual([
      'ARR',
      '≥',
      '$1,000,000',
      '',
    ]);
    for (const button of buttons) {
      expect(button).toHaveAttribute('data-variant', 'ghost');
      expect(button).toHaveAttribute('data-color', 'neutral');
      expect(button).toHaveAttribute('data-size', 'sm');
    }
  });

  it('passes the danger color to every segment', () => {
    render(
      <FilterChip.Root aria-label="Deleted filter" color="danger">
        <FilterChip.Property>Deleted</FilterChip.Property>
        <FilterChip.Action aria-label="Remove filter">
          <IconX />
        </FilterChip.Action>
      </FilterChip.Root>,
    );

    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveAttribute('data-color', 'danger');
    }
  });
});
