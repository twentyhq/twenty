import { type Meta, type StoryObj } from '@storybook/react-vite';

import { SubscriptionInfoContainer } from '@/settings/billing/components/SubscriptionInfoContainer';
import { UsagePieChart } from '@/settings/usage/components/UsagePieChart';
import { ComponentDecorator } from 'twenty-ui/testing';

const meta: Meta<typeof UsagePieChart> = {
  title: 'Modules/Settings/Usage/UsagePieChart',
  component: UsagePieChart,
  decorators: [
    (Story) => (
      <div style={{ width: 600 }}>
        <SubscriptionInfoContainer>
          <Story />
        </SubscriptionInfoContainer>
      </div>
    ),
    ComponentDecorator,
  ],
};

export default meta;

type Story = StoryObj<typeof UsagePieChart>;

export const ByOperationType: Story = {
  args: {
    data: [
      { category: 'Chats', value: 12.4 },
      { category: 'Agents', value: 6.1 },
      { category: 'Workflow Execution', value: 3.2 },
      { category: 'Web Search', value: 1.05 },
      { category: 'Code Execution', value: 0.4 },
    ],
  },
};

export const SingleCategory: Story = {
  args: {
    data: [{ category: 'Chats', value: 4.2 }],
  },
};
