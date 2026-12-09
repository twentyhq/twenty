import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { runComponentConformance } from '@test-utilities/conformance/runComponentConformance';
import { Button } from '@ui/primitives/input/Button/Button';

import { ApprovalCard } from '../ApprovalCard';
import styles from '../ApprovalCard.module.scss';
import { ApprovalCardPagerProvider } from '../ApprovalCardPagerProvider';
import { type ApprovalCardPager } from '../types/ApprovalCardPager';

const buildPager = (
  overrides: Partial<ApprovalCardPager> = {},
): ApprovalCardPager => ({
  index: 0,
  count: 3,
  onIndexChange: vi.fn(),
  positionText: '1/3',
  previousLabel: 'Previous request',
  nextLabel: 'Next request',
  'aria-label': 'Requests',
  ...overrides,
});

runComponentConformance({
  name: 'ApprovalCard',
  element: (
    <ApprovalCard title="Decline booking" actions={<Button>Decline</Button>}>
      Intro call
    </ApprovalCard>
  ),
  refInstanceOf: HTMLDivElement,
  ownClassName: styles.root,
});

describe('ApprovalCard pager', () => {
  it('shows the provided pager before the actions', () => {
    render(
      <ApprovalCardPagerProvider pager={buildPager()}>
        <ApprovalCard
          title="Decline booking"
          actions={<Button>Decline</Button>}
        />
      </ApprovalCardPagerProvider>,
    );

    const pager = screen.getByRole('group', { name: 'Requests' });
    const action = screen.getByRole('button', { name: 'Decline' });

    expect(pager).toHaveTextContent('1/3');
    expect(
      pager.compareDocumentPosition(action) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('requests the neighboring request', async () => {
    const onIndexChange = vi.fn();

    render(
      <ApprovalCardPagerProvider
        pager={buildPager({ index: 1, positionText: '2/3', onIndexChange })}
      >
        <ApprovalCard title="Decline booking" />
      </ApprovalCardPagerProvider>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Next request' }));

    expect(onIndexChange).toHaveBeenCalledWith(2);
  });

  it('shows the pager in a card without hint or actions', () => {
    render(
      <ApprovalCardPagerProvider pager={buildPager()}>
        <ApprovalCard title="Decline booking" actions={false} />
      </ApprovalCardPagerProvider>,
    );

    expect(screen.getByRole('group', { name: 'Requests' })).toBeVisible();
  });

  it('shows the tooltip when hovering the pager', async () => {
    render(
      <ApprovalCardPagerProvider
        pager={buildPager({ tooltip: 'Nothing runs until all are answered' })}
      >
        <ApprovalCard title="Decline booking" />
      </ApprovalCardPagerProvider>,
    );

    await userEvent.hover(screen.getByRole('group', { name: 'Requests' }));

    expect(
      await screen.findByText('Nothing runs until all are answered'),
    ).toBeVisible();
  });

  it.each([
    ['without a provider', <ApprovalCard key="card" title="Decline booking" />],
    [
      'with a null pager',
      <ApprovalCardPagerProvider key="card" pager={null}>
        <ApprovalCard title="Decline booking" />
      </ApprovalCardPagerProvider>,
    ],
  ])('shows no pager %s', (_caseName, element) => {
    render(element);

    expect(screen.queryByRole('group')).not.toBeInTheDocument();
  });

  it('shows the pager once when a card holds another card', () => {
    render(
      <ApprovalCardPagerProvider pager={buildPager()}>
        <ApprovalCard title="Send email">
          <ApprovalCard title="Sent" />
        </ApprovalCard>
      </ApprovalCardPagerProvider>,
    );

    expect(screen.getAllByRole('group', { name: 'Requests' })).toHaveLength(1);
  });

  it('reports when the pager is drawn and when it is gone', () => {
    const onDrawnChange = vi.fn();
    const pager = buildPager({ onDrawnChange });

    const { rerender } = render(
      <ApprovalCardPagerProvider pager={pager}>
        <ApprovalCard title="Decline booking" />
      </ApprovalCardPagerProvider>,
    );

    expect(onDrawnChange.mock.calls).toEqual([[true]]);

    rerender(
      <ApprovalCardPagerProvider pager={pager}>
        <span>Booking declined</span>
      </ApprovalCardPagerProvider>,
    );

    expect(onDrawnChange.mock.calls).toEqual([[true], [false]]);
  });
});
