import { type Meta, type StoryObj } from '@storybook/react-vite';

import { ErrorState } from '@ui/components/feedback/ErrorState/ErrorState';
import { IconRefresh } from '@ui/icon';
import { Button } from '@ui/primitives/input/Button/Button';
import { A11Y_DEFER_COLOR_CONTRAST, ComponentDecorator } from '@ui/testing';

const meta: Meta<typeof ErrorState.Root> = {
  id: 'ui-feedback-errorstate',
  title: 'UI/Components/Feedback/ErrorState',
  component: ErrorState.Root,
  decorators: [ComponentDecorator],
  parameters: {
    a11y: A11Y_DEFER_COLOR_CONTRAST,
    container: { width: 480 },
  },
};

export default meta;
type Story = StoryObj<typeof ErrorState.Root>;

export const Display: Story = {
  render: (args) => (
    <ErrorState.Root {...args}>
      <ErrorState.Content>
        <ErrorState.Title>We couldn't load the plans</ErrorState.Title>
        <ErrorState.Description>
          Something went wrong while contacting our billing service.
        </ErrorState.Description>
      </ErrorState.Content>
      <Button variant="outline" startIcon={<IconRefresh />}>
        Try again
      </Button>
    </ErrorState.Root>
  ),
};
