import { type Meta, type StoryObj } from '@storybook/react-vite';
import { ListItem } from 'twenty-ui/primitives/navigation';
import { ComponentDecorator } from 'twenty-ui/testing';

import { InboxThreadListGroup } from '@/inbox/components/InboxThreadListGroup';

const meta: Meta<typeof InboxThreadListGroup> = {
  title: 'Modules/AI/AiChatThreadListGroup',
  component: InboxThreadListGroup,
  decorators: [ComponentDecorator],
  parameters: { container: { width: 560 } },
};

export default meta;
type Story = StoryObj<typeof InboxThreadListGroup>;

export const Today: Story = {
  args: {
    title: 'Today',
    children: (
      <ListItem description="09:00" descriptionPlacement="end">
        Board deck numbers
      </ListItem>
    ),
  },
};
