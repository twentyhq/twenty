import { runComponentConformance } from '@test-utilities/conformance/runComponentConformance';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { AutoLinkText } from '../AutoLinkText';

runComponentConformance({
  name: 'AutoLinkText',
  element: <AutoLinkText>Read https://twenty.com today</AutoLinkText>,
  refInstanceOf: HTMLSpanElement,
});

it('turns URLs into links that do not trigger the surrounding row', async () => {
  const user = userEvent.setup();
  const handleRowClick = vi.fn();
  const handleRowKeyDown = vi.fn();

  render(
    <div
      role="group"
      aria-label="Record row"
      onClick={handleRowClick}
      onKeyDown={handleRowKeyDown}
    >
      <AutoLinkText>Read https://twenty.com/docs today</AutoLinkText>
    </div>,
  );

  const link = screen.getByRole('link', { name: 'https://twenty.com/docs' });

  expect(link).toHaveAttribute('href', 'https://twenty.com/docs');
  expect(link).toHaveAttribute('target', '_blank');
  expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  expect(link.parentElement).toHaveTextContent(
    'Read https://twenty.com/docs today',
  );

  await user.click(link);

  expect(handleRowClick).not.toHaveBeenCalled();
});

it('renders nothing for empty text', () => {
  const { container } = render(<AutoLinkText>{''}</AutoLinkText>);

  expect(container).toBeEmptyDOMElement();
});
