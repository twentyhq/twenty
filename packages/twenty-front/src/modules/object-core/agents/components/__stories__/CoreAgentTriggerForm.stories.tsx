import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { type AgentTrigger } from 'twenty-shared/application';
import { ComponentDecorator } from 'twenty-ui/testing';

import { CoreAgentTriggerForm } from '@/object-core/agents/components/CoreAgentTriggerForm';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { WorkspaceDecorator } from '~/testing/decorators/WorkspaceDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';

const TRIGGER_BASE = {
  id: '6f1b5a3e-3c3f-4f4a-9a43-0a7f5d6c2b11',
  isActive: true,
  instructions: null,
};

const CRON_TRIGGER: AgentTrigger = {
  ...TRIGGER_BASE,
  type: 'CRON',
  settings: { pattern: '30 9 */2 * *' },
};

const RECORD_TRIGGER: AgentTrigger = {
  ...TRIGGER_BASE,
  type: 'DATABASE_EVENT',
  settings: {
    eventName: 'person.updated',
    updatedFields: ['jobTitle'],
    condition: "jobTitle == 'CEO'",
  },
};

const onTriggerChange = fn();

const meta: Meta<typeof CoreAgentTriggerForm> = {
  title: 'Modules/ObjectCore/Agents/CoreAgentTriggerForm',
  component: CoreAgentTriggerForm,
  parameters: { msw: graphqlMocks },
  args: { trigger: CRON_TRIGGER, isReadOnly: false, onTriggerChange },
  decorators: [
    ComponentDecorator,
    ObjectMetadataItemsDecorator,
    ToastDecorator,
    MemoryRouterDecorator,
    WorkspaceDecorator,
  ],
  beforeEach: () => {
    onTriggerChange.mockClear();
  },
};

export default meta;

type Story = StoryObj<typeof CoreAgentTriggerForm>;

export const ChangeSchedule: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const hourInput = await canvas.findByDisplayValue('9');

    await userEvent.clear(hourInput);
    await userEvent.type(hourInput, '7');

    await waitFor(() =>
      expect(onTriggerChange).toHaveBeenLastCalledWith({
        ...CRON_TRIGGER,
        settings: { pattern: '30 7 */2 * *' },
      }),
    );
  },
};

export const ChangeRecordType: Story = {
  args: { trigger: RECORD_TRIGGER },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Fields (Optional)')).toBeVisible();
    expect(await canvas.findByText('Condition (Optional)')).toBeVisible();

    await userEvent.click(
      await canvas.findByRole('button', { name: 'People' }),
    );
    await userEvent.type(
      await screen.findByRole('searchbox', { name: 'Search' }),
      'Companies',
    );
    await userEvent.keyboard('{Enter}');

    await waitFor(() =>
      expect(onTriggerChange).toHaveBeenCalledWith({
        ...RECORD_TRIGGER,
        settings: { eventName: 'company.updated' },
      }),
    );
  },
};

export const AppEvent: Story = {
  args: {
    trigger: {
      ...TRIGGER_BASE,
      type: 'APP_EVENT',
      settings: {
        eventUniversalIdentifier: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Event')).toBeVisible();
    expect(canvas.queryByText('Conditions')).not.toBeInTheDocument();
  },
};
