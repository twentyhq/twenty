import { type Meta, type StoryObj } from '@storybook/react-vite';
import { type MouseEvent } from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';

import { Text } from '@ui/primitives/typography/Text/Text';
import { A11Y_DEFER_COLOR_CONTRAST, ComponentDecorator } from '@ui/testing';
import { themeCssVariables } from '@ui/theme';

import { Breadcrumb } from '../Breadcrumb';

const LONG_CURRENT_LABEL =
  'A company name that needs more room than the page header';

const meta: Meta<typeof Breadcrumb> = {
  title: 'Primitives/Navigation/Breadcrumb/Interactions',
  component: Breadcrumb,
  decorators: [ComponentDecorator],
  parameters: {
    container: { width: 350 },
    a11y: A11Y_DEFER_COLOR_CONTRAST,
  },
  args: {
    links: [
      { children: 'Objects', href: '/objects' },
      { children: 'Companies', href: '/companies' },
      { children: 'New' },
    ],
  },
};

export default meta;
type Story = StoryObj<typeof Breadcrumb>;

export const Semantics: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const navigation = canvas.getByRole('navigation', { name: 'Breadcrumb' });

    await expect(within(navigation).getAllByRole('listitem')).toHaveLength(3);
    await expect(within(navigation).getAllByRole('link')).toHaveLength(2);
    await expect(canvas.getByText('New')).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(
      canvas.getByRole('link', { name: 'Objects' }),
    ).not.toHaveAttribute('aria-current');

    for (const separator of canvas.getAllByText('/')) {
      await expect(separator).toHaveAttribute('aria-hidden', 'true');
    }
  },
};

export const LinkActivation: Story = {
  args: {
    onClick: fn((event: MouseEvent<HTMLElement>) => event.preventDefault()),
    links: [
      { children: 'Objects', href: '/objects' },
      {
        children: 'Companies',
        href: '/companies',
        render: (
          <a href="/companies" data-composed="true">
            Companies
          </a>
        ),
      },
    ],
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const objects = canvas.getByRole('link', { name: 'Objects' });
    const companies = canvas.getByRole('link', { name: 'Companies' });

    await userEvent.tab();
    await expect(objects).toHaveFocus();
    await expect(getComputedStyle(objects).outlineStyle).toBe('solid');
    await expect(getComputedStyle(objects).outlineOffset).toBe('-2px');
    await userEvent.keyboard('{Enter}');
    await expect(args.onClick).toHaveBeenCalledTimes(1);
    await userEvent.tab();
    await expect(companies).toHaveFocus();
    await expect(companies).toHaveAttribute('href', '/companies');
    await expect(companies).toHaveAttribute('data-composed', 'true');
    await expect(companies).toHaveAttribute('aria-current', 'page');
    await userEvent.keyboard('{Enter}');
    await expect(args.onClick).toHaveBeenCalledTimes(2);
    await userEvent.click(objects);
    await expect(args.onClick).toHaveBeenCalledTimes(3);
  },
};

export const TruncationBehavior: Story = {
  args: {
    links: [
      { children: 'Objects', href: '/objects' },
      { children: 'Companies', href: '/companies' },
      { children: LONG_CURRENT_LABEL },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const current = canvas.getByText(LONG_CURRENT_LABEL);
    const objects = canvas.getByRole('link', { name: 'Objects' });
    const companies = canvas.getByRole('link', { name: 'Companies' });

    await expect(current.scrollWidth).toBeGreaterThan(current.clientWidth);
    await expect(getComputedStyle(current).textOverflow).toBe('ellipsis');
    await expect(current).toHaveAttribute('title', LONG_CURRENT_LABEL);
    await expect(objects.scrollWidth).toBe(objects.clientWidth);
    await expect(companies.scrollWidth).toBe(companies.clientWidth);
    await expect(current.getBoundingClientRect().right).toBeLessThanOrEqual(
      canvas.getByRole('navigation').getBoundingClientRect().right + 1,
    );
  },
};

export const TruncateAll: Story = {
  args: {
    truncate: 'all',
    links: [
      { children: 'International business development team', href: '/team' },
      { children: 'Acme', href: '/acme' },
      { children: LONG_CURRENT_LABEL },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const team = canvas.getByRole('link', {
      name: 'International business development team',
    });
    const company = canvas.getByRole('link', { name: 'Acme' });
    const current = canvas.getByText(LONG_CURRENT_LABEL);

    await expect(team.clientWidth).toBeGreaterThan(0);
    await expect(team.scrollWidth).toBeGreaterThan(team.clientWidth);
    await expect(company.scrollWidth).toBe(company.clientWidth);
    await expect(current.clientWidth).toBeGreaterThan(team.clientWidth);
    await expect(current.scrollWidth).toBeGreaterThan(current.clientWidth);
  },
};

export const SingleItem: Story = {
  args: { links: [{ children: 'Settings' }] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText('Settings')).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(canvas.queryByRole('link')).not.toBeInTheDocument();
    await expect(canvas.queryByText('/')).not.toBeInTheDocument();
  },
};

export const Empty: Story = {
  args: { links: [] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole('list')).toBeEmptyDOMElement();
    await expect(canvas.queryByRole('link')).not.toBeInTheDocument();
  },
};

export const NativeIntegration: Story = {
  args: {
    'aria-label': 'Record path',
    ref: fn(),
    render: <nav data-composed-root="true" />,
    links: [
      {
        children: 'Workspace',
        href: '#workspace',
        target: '_blank',
        rel: 'noopener noreferrer',
        download: 'workspace.csv',
        referrerPolicy: 'no-referrer',
        'aria-current': 'location',
        title: '',
        ref: fn(),
        onClick: fn((event: MouseEvent<HTMLAnchorElement>) =>
          event.preventDefault(),
        ),
        render: (props) => (
          <a {...props} data-composed-link="true">
            {props.children}
          </a>
        ),
      },
      { children: 'Companies', href: '#companies', 'aria-current': false },
    ],
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const navigation = canvas.getByRole('navigation', { name: 'Record path' });
    const workspace = canvas.getByRole('link', { name: 'Workspace' });
    const companies = canvas.getByRole('link', { name: 'Companies' });

    await expect(navigation).toHaveAttribute('data-composed-root', 'true');
    await expect(args.ref).toHaveBeenCalledWith(navigation);
    await expect(workspace).toHaveAttribute('href', '#workspace');
    await expect(workspace).toHaveAttribute('target', '_blank');
    await expect(workspace).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(workspace).toHaveAttribute('download', 'workspace.csv');
    await expect(workspace).toHaveAttribute('referrerpolicy', 'no-referrer');
    await expect(workspace).toHaveAttribute('title', '');
    await expect(workspace).toHaveAttribute('aria-current', 'location');
    await expect(workspace).toHaveAttribute('data-composed-link', 'true');
    await expect(args.links[0]?.ref).toHaveBeenCalledWith(workspace);
    await expect(companies).toHaveAttribute('aria-current', 'false');
    await userEvent.tab();
    await expect(workspace).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(args.links[0]?.onClick).toHaveBeenCalledTimes(1);
    await userEvent.keyboard('{Control>}');
    await userEvent.click(workspace);
    await userEvent.keyboard('{/Control}');
    await expect(args.links[0]?.onClick).toHaveBeenCalledTimes(2);
  },
};

export const ConsistentWeight: Story = {
  render: (args) => (
    <Text
      role="region"
      aria-label="Semibold header"
      style={{ fontWeight: themeCssVariables.font.weight.semiBold }}
    >
      <Breadcrumb links={args.links} />
    </Text>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const header = canvas.getByRole('region', { name: 'Semibold header' });
    const navigation = canvas.getByRole('navigation', { name: 'Breadcrumb' });

    await expect(getComputedStyle(header).fontWeight).toBe('600');
    await expect(getComputedStyle(navigation).fontWeight).toBe('500');
    await expect(
      getComputedStyle(canvas.getByRole('link', { name: 'Companies' }))
        .fontWeight,
    ).toBe('500');
    await expect(getComputedStyle(canvas.getByText('New')).fontWeight).toBe(
      '500',
    );
  },
};
