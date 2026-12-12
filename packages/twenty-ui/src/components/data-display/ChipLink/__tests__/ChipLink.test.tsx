import { runComponentConformance } from '@test-utilities/conformance/runComponentConformance';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { ChipLink } from '../ChipLink';

runComponentConformance({
  name: 'ChipLink',
  element: <ChipLink href="https://twenty.com">twenty.com</ChipLink>,
  refInstanceOf: HTMLAnchorElement,
});

it('opens safe destinations in a new tab and drops unsafe ones', () => {
  render(
    <>
      <ChipLink href="twenty.com">Website</ChipLink>
      <ChipLink href="javascript:alert(1)">Unsafe</ChipLink>
    </>,
  );

  const link = screen.getByRole('link', { name: 'Website' });

  expect(link).toHaveAttribute('href', 'https://twenty.com');
  expect(link).toHaveAttribute('target', '_blank');
  expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  expect(screen.getByText('Unsafe').closest('a')).not.toHaveAttribute('href');
});

it('renders nothing without a label', () => {
  const { container } = render(
    <>
      <ChipLink href="https://twenty.com" />
      <ChipLink href="https://twenty.com">{''}</ChipLink>
    </>,
  );

  expect(container).toBeEmptyDOMElement();
});

it('keeps the click on the link instead of the surrounding row', async () => {
  const user = userEvent.setup();
  const handleRowClick = vi.fn();
  const handleRowKeyDown = vi.fn();
  const handleLinkClick = vi.fn((event) => event.preventDefault());

  render(
    <div
      role="group"
      aria-label="Record row"
      onClick={handleRowClick}
      onKeyDown={handleRowKeyDown}
    >
      <ChipLink href="mailto:hello@twenty.com" onClick={handleLinkClick}>
        hello@twenty.com
      </ChipLink>
    </div>,
  );

  await user.click(screen.getByRole('link', { name: 'hello@twenty.com' }));

  expect(handleLinkClick).toHaveBeenCalledTimes(1);
  expect(handleRowClick).not.toHaveBeenCalled();
});

it('isolates the label direction so it can be ellipsized inside the chip', () => {
  render(
    <ChipLink href="tel:+972521234567" dir="ltr">
      +972 52 123 4567
    </ChipLink>,
  );

  const link = screen.getByRole('link', { name: '+972 52 123 4567' });
  const label = screen.getByText('+972 52 123 4567');

  expect(link).toHaveAttribute('dir', 'ltr');
  expect(label).toHaveAttribute('dir', 'ltr');
  expect(label).not.toBe(link);
  expect(link).toContainElement(label);
});
