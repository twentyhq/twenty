import { runComponentConformance } from '@test-utilities/conformance/runComponentConformance';
import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { TextLink } from '../TextLink';

runComponentConformance({
  name: 'TextLink',
  element: <TextLink href="mailto:hello@twenty.com">hello@twenty.com</TextLink>,
  refInstanceOf: HTMLAnchorElement,
});

it('opens safe destinations in a new tab and drops unsafe ones', () => {
  render(
    <>
      <TextLink href="tel:+33123456789">+33 1 23 45 67 89</TextLink>
      <TextLink href="javascript:alert(1)">Unsafe</TextLink>
    </>,
  );

  const link = screen.getByRole('link', { name: '+33 1 23 45 67 89' });

  expect(link).toHaveAttribute('href', 'tel:+33123456789');
  expect(link).toHaveAttribute('target', '_blank');
  expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  expect(screen.getByText('Unsafe')).not.toHaveAttribute('href');
});
