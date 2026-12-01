import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { runComponentConformance } from '@test-utilities/conformance/runComponentConformance';
import { Button } from '@ui/primitives/input/Button/Button';

import { AskCard } from '../AskCard';
import styles from '../AskCard.module.scss';

runComponentConformance({
  name: 'AskCard',
  element: (
    <AskCard title="Decline booking" actions={<Button>Decline</Button>}>
      Intro call
    </AskCard>
  ),
  refInstanceOf: HTMLDivElement,
  ownClassName: styles.root,
});

describe('AskCard', () => {
  it('shows the header, content, outcome and footer slots', () => {
    render(
      <AskCard
        title="Decline booking"
        titleEndElement="Ada Lovelace"
        headerEndElement="1/2"
        description="Tuesday 10:00"
        outcome="Declined by Grace"
        hint="The guest gets an email"
        actions={<Button>Decline</Button>}
      >
        Intro call with Ada
      </AskCard>,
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
      <AskCard
        title="Decline booking"
        icon={<svg role="img" aria-label="Calendar" />}
        actions={<Button>Decline</Button>}
      >
        Intro call
      </AskCard>,
    );

    expect(screen.queryByRole('img', { name: 'Calendar' })).toBeNull();
  });

  it('renders a card with only content', () => {
    render(<AskCard>Only content</AskCard>);

    expect(screen.getByText('Only content')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
