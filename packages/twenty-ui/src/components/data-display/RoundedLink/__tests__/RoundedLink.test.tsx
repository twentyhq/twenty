import { runComponentConformance } from '@test-utilities/conformance/runComponentConformance';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { RoundedLink } from '../RoundedLink';

runComponentConformance({
  name: 'RoundedLink',
  element: <RoundedLink href="https://twenty.com">twenty.com</RoundedLink>,
  refInstanceOf: HTMLAnchorElement,
});

it('opens safe destinations in a new tab and drops unsafe ones', () => {
  render(
    <>
      <RoundedLink href="twenty.com">Website</RoundedLink>
      <RoundedLink href="javascript:alert(1)">Unsafe</RoundedLink>
    </>,
  );

  const link = screen.getByRole('link', { name: 'Website' });

  expect(link).toHaveAttribute('href', 'https://twenty.com');
  expect(link).toHaveAttribute('target', '_blank');
  expect(link).toHaveAttribute('rel', 'noreferrer');
  expect(screen.getByText('Unsafe').closest('a')).not.toHaveAttribute('href');
});

it('renders nothing without a label', () => {
  const { container } = render(
    <>
      <RoundedLink href="https://twenty.com" />
      <RoundedLink href="https://twenty.com">{''}</RoundedLink>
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
      <RoundedLink href="mailto:hello@twenty.com" onClick={handleLinkClick}>
        hello@twenty.com
      </RoundedLink>
    </div>,
  );

  await user.click(screen.getByRole('link', { name: 'hello@twenty.com' }));

  expect(handleLinkClick).toHaveBeenCalledTimes(1);
  expect(handleRowClick).not.toHaveBeenCalled();
});

it('isolates the label direction so it can be ellipsized inside the chip', () => {
  render(
    <RoundedLink href="tel:+972521234567" dir="ltr">
      +972 52 123 4567
    </RoundedLink>,
  );

  const link = screen.getByRole('link', { name: '+972 52 123 4567' });
  const label = screen.getByText('+972 52 123 4567');

  expect(link).toHaveAttribute('dir', 'ltr');
  expect(label).toHaveAttribute('dir', 'ltr');
  expect(label).not.toBe(link);
  expect(link).toContainElement(label);
});
