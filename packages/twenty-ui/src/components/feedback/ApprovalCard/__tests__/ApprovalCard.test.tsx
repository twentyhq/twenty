import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { runComponentConformance } from '@test-utilities/conformance/runComponentConformance';
import { Button } from '@ui/primitives/input/Button/Button';

import { ApprovalCard } from '../ApprovalCard';
import styles from '../ApprovalCard.module.scss';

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

describe('ApprovalCard', () => {
  it('shows the title, content, hint and actions', async () => {
    const onDecline = vi.fn();

    render(
      <ApprovalCard
        title="Decline booking"
        hint="The guest gets an email"
        actions={
          <>
            <Button>Keep it</Button>
            <Button onClick={onDecline}>Decline</Button>
          </>
        }
      >
        Intro call with Ada
      </ApprovalCard>,
    );

    expect(screen.getByText('Decline booking')).toBeInTheDocument();
    expect(screen.getByText('Intro call with Ada')).toBeInTheDocument();
    expect(screen.getByText('The guest gets an email')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Keep it' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Decline' }));

    expect(onDecline).toHaveBeenCalledTimes(1);
  });

  it('keeps the title icon out of the accessibility tree', () => {
    render(
      <ApprovalCard
        title="Decline booking"
        icon={<svg role="img" aria-label="Calendar" />}
        actions={<Button>Decline</Button>}
      >
        Intro call
      </ApprovalCard>,
    );

    expect(screen.queryByRole('img', { name: 'Calendar' })).toBeNull();
  });
});
