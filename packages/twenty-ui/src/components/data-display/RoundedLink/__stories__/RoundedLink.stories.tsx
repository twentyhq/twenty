import { type Meta, type StoryObj } from '@storybook/react-vite';
import { type MouseEvent } from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';

import { RoundedLink, OverflowingList } from '@ui/components';
import { A11Y_DEFER_COLOR_CONTRAST, ComponentDecorator } from '@ui/testing';
import { isDefined } from '@ui/utilities/utils/isDefined';

const meta: Meta<typeof RoundedLink> = {
  id: 'ui-data-display-roundedlink',
  title: 'UI/Components/Data display/RoundedLink',
  component: RoundedLink,
  decorators: [ComponentDecorator],
  parameters: {
    container: { width: 320 },
    a11y: A11Y_DEFER_COLOR_CONTRAST,
  },
  args: {
    href: 'mailto:sarah.miller@initech.com',
    children: 'sarah.miller@initech.com',
  },
  argTypes: {
    className: { control: false },
    color: { control: 'inline-radio', options: ['primary', 'secondary'] },
  },
};

export default meta;

type Story = StoryObj<typeof RoundedLink>;

export const Display: Story = {};

export const Secondary: Story = {
  args: { color: 'secondary' },
};

const CONTACT_LINKS = [
  {
    href: 'mailto:sarah.miller@initech.com',
    label: 'sarah.miller@initech.com',
  },
  { href: 'tel:+33123456789', label: '+33 1 23 45 67 89', dir: 'ltr' as const },
  { href: 'https://twenty.com', label: 'twenty.com' },
  { href: 'https://www.linkedin.com/company/twenty', label: 'twenty' },
];

export const InOverflowingList: Story = {
  parameters: { container: { width: 340 } },
  render: () => (
    <OverflowingList showOverflowCount overflowLabel="Show all links">
      {CONTACT_LINKS.map(({ href, label, dir }) => (
        <RoundedLink key={href} href={href} dir={dir}>
          {label}
        </RoundedLink>
      ))}
    </OverflowingList>
  ),
};

export const Truncated: Story = {
  render: (args) => (
    <div style={{ width: 120 }}>
      <RoundedLink {...args} dir="ltr" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const link = canvas.getByRole('link', {
      name: 'sarah.miller@initech.com',
    });
    const label = canvas.getByText('sarah.miller@initech.com');
    const labelContainer = label.parentElement;

    if (!isDefined(labelContainer)) {
      throw new Error('The link label must have a truncation container');
    }

    await expect(link).toHaveAttribute('dir', 'ltr');
    await expect(link.getBoundingClientRect().height).toBe(20);
    await expect(getComputedStyle(labelContainer).textOverflow).toBe(
      'ellipsis',
    );
    await expect(labelContainer.scrollWidth).toBeGreaterThan(
      labelContainer.clientWidth,
    );
  },
};

const handleRowClick = fn();
const handleRowKeyDown = fn();
const handleLinkClick = fn((event: MouseEvent<HTMLAnchorElement>) => {
  event.preventDefault();
});

export const ClickAndKeyboard: Story = {
  args: { onClick: handleLinkClick },
  render: (args) => (
    <div
      role="group"
      aria-label="Record row"
      onClick={handleRowClick}
      onKeyDown={handleRowKeyDown}
    >
      <RoundedLink {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const link = canvas.getByRole('link', {
      name: 'sarah.miller@initech.com',
    });

    await expect(link).toHaveAttribute(
      'href',
      'mailto:sarah.miller@initech.com',
    );
    await userEvent.tab();
    await expect(link).toHaveFocus();
    await expect(getComputedStyle(link).outlineStyle).toBe('solid');
    await userEvent.keyboard('{Enter}');
    await userEvent.click(link);
    await expect(handleLinkClick).toHaveBeenCalledTimes(2);
    await expect(handleRowClick).not.toHaveBeenCalled();
  },
};

export const UnsafeDestination: Story = {
  args: {
    href: 'javascript:alert(1)',
    children: 'Unavailable destination',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByText('Unavailable destination').closest('a'),
    ).not.toHaveAttribute('href');
    await expect(canvas.queryByRole('link')).not.toBeInTheDocument();
  },
};

export const CatalogDark: Story = {
  globals: { colorScheme: 'dark' },
  tags: ['!autodocs'],
  render: InOverflowingList.render,
  parameters: InOverflowingList.parameters,
};

export const RightToLeft: Story = {
  render: () => (
    <div dir="rtl" style={{ display: 'flex', gap: 4 }}>
      <RoundedLink href="tel:+972521234567" dir="ltr">
        +972 52 123 4567
      </RoundedLink>
      <RoundedLink href="mailto:john.levi@globex.co.il">
        john.levi@globex.co.il
      </RoundedLink>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const phone = canvas.getByRole('link', { name: '+972 52 123 4567' });
    const email = canvas.getByRole('link', { name: 'john.levi@globex.co.il' });

    await expect(phone).toHaveAttribute('dir', 'ltr');
    await expect(email).toHaveAttribute('dir', 'auto');
    await expect(email.getBoundingClientRect().right).toBeLessThanOrEqual(
      phone.getBoundingClientRect().left,
    );
  },
};
