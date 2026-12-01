import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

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
  it('shows the header, content, outcome and footer slots', () => {
    render(
      <ApprovalCard
        title="Decline booking"
        titleEndElement="Ada Lovelace"
        headerEndElement="1/2"
        description="Tuesday 10:00"
        outcome="Declined by Grace"
        hint="The guest gets an email"
        actions={<Button>Decline</Button>}
      >
        Intro call with Ada
      </ApprovalCard>,
    );

    expect(screen.getByText('Decline booking')).toBeInTheDocument();
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
    expect(screen.getByText('1/2')).toBeInTheDocument();
    expect(screen.getByText('Tuesday 10:00')).toBeInTheDocument();
    expect(screen.getByText('Intro call with Ada')).toBeInTheDocument();
    expect(screen.getByText('Declined by Grace')).toBeInTheDocument();
    expect(screen.getByText('The guest gets an email')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Decline' })).toBeInTheDocument();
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

  it('renders a card with only content', () => {
    render(<ApprovalCard>Only content</ApprovalCard>);

    expect(screen.getByText('Only content')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
