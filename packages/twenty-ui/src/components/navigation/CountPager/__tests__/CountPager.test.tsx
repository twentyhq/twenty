import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { runComponentConformance } from '@test-utilities/conformance/runComponentConformance';

import { CountPager } from '../CountPager';
import styles from '../CountPager.module.scss';

runComponentConformance({
  name: 'CountPager',
  element: (
    <CountPager
      index={0}
      count={3}
      positionText="1 of 3"
      previousLabel="Previous item"
      nextLabel="Next item"
      onIndexChange={vi.fn()}
    />
  ),
  refInstanceOf: HTMLDivElement,
  ownClassName: styles.pager,
});

it.each([
  { index: 8, label: 'Next item', target: 9 },
  { index: 1, label: 'Previous item', target: 0 },
])(
  'retains keyboard focus at the compact pager boundary for $label',
  async ({ index, label, target }) => {
    const user = userEvent.setup();
    const onIndexChange = vi.fn();
    const pager = (currentIndex: number) => (
      <CountPager
        compact
        orientation="vertical"
        count={10}
        index={currentIndex}
        positionText={`${currentIndex + 1}/10`}
        previousLabel="Previous item"
        nextLabel="Next item"
        onIndexChange={onIndexChange}
      />
    );
    const { rerender } = render(pager(index));
    const button = screen.getByRole('button', { name: label });
    button.focus();
    await user.keyboard(' ');
    expect(onIndexChange).toHaveBeenCalledWith(target);
    rerender(pager(target));
    expect(button).toHaveFocus();
    expect(button).toHaveAttribute('aria-disabled', 'true');
    await user.keyboard(' ');
    expect(onIndexChange).toHaveBeenCalledTimes(1);
  },
);
