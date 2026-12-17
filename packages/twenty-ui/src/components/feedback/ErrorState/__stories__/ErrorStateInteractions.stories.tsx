import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { ErrorState } from '@ui/components/feedback/ErrorState/ErrorState';
import { Button } from '@ui/primitives/input/Button/Button';
import { A11Y_DEFER_COLOR_CONTRAST, ComponentDecorator } from '@ui/testing';

const meta: Meta<typeof ErrorState.Root> = {
  id: 'ui-feedback-errorstate-interactions',
  title: 'UI/Components/Feedback/ErrorState/Interactions',
  component: ErrorState.Root,
  tags: ['!autodocs'],
  decorators: [ComponentDecorator],
  parameters: { a11y: A11Y_DEFER_COLOR_CONTRAST },
};

export default meta;
type Story = StoryObj<typeof ErrorState.Root>;

const DESCRIPTION =
  'Something went wrong while contacting our billing service. Check your connection and try again.';
const onRetry = fn();

export const NarrowContainer: Story = {
  render: () => (
    <ErrorState.Root style={{ width: 192 }}>
      <ErrorState.Content>
        <ErrorState.Title>We couldn't load the plans</ErrorState.Title>
        <ErrorState.Description>{DESCRIPTION}</ErrorState.Description>
      </ErrorState.Content>
      <Button variant="outline" onClick={onRetry}>
        Try again
      </Button>
    </ErrorState.Root>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const description = canvas.getByText(DESCRIPTION);
    const retry = canvas.getByRole('button', { name: 'Try again' });

    await expect(description).toBeVisible();
    const lineHeight = parseFloat(getComputedStyle(description).lineHeight);
    await expect(description.clientHeight).toBeGreaterThan(2 * lineHeight);
    await expect(description.scrollHeight).toBeLessThanOrEqual(
      description.clientHeight + 1,
    );
    await expect(description.scrollWidth).toBeLessThanOrEqual(
      description.clientWidth,
    );
    await expect(
      description.getBoundingClientRect().bottom,
    ).toBeLessThanOrEqual(retry.getBoundingClientRect().top);

    onRetry.mockClear();
    retry.focus();
    await userEvent.keyboard('{Enter}');
    await expect(onRetry).toHaveBeenCalledTimes(1);
  },
};

export const PageNotFound: Story = {
  render: () => (
    <ErrorState.Root>
      <ErrorState.Content>
        <ErrorState.Title level={1}>Page not found</ErrorState.Title>
        <ErrorState.Description>This page has moved.</ErrorState.Description>
      </ErrorState.Content>
      <a href="/">Back to content</a>
    </ErrorState.Root>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole('heading', { level: 1, name: 'Page not found' }),
    ).toBeVisible();
    await expect(canvas.getByText('This page has moved.')).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: 'Back to content' }),
    ).toHaveAttribute('href', '/');
  },
};
