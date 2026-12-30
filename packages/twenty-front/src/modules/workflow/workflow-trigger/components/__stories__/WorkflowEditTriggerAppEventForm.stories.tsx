import { type WorkflowAppEventTrigger } from '@/workflow/types/Workflow';
import { WorkflowEditTriggerAppEventForm } from '@/workflow/workflow-trigger/components/WorkflowEditTriggerAppEventForm';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { graphql, HttpResponse } from 'msw';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { StepLogicalOperator, ViewFilterOperand } from 'twenty-shared/types';
import { ComponentDecorator } from 'twenty-ui/testing';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { WorkflowStepActionDrawerDecorator } from '~/testing/decorators/WorkflowStepActionDrawerDecorator';
import { WorkflowStepDecorator } from '~/testing/decorators/WorkflowStepDecorator';
import { WorkspaceDecorator } from '~/testing/decorators/WorkspaceDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';

const MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER =
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

const CONNECTION_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER =
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

const DEFAULT_TRIGGER: WorkflowAppEventTrigger = {
  name: 'Message received',
  type: 'APP_EVENT',
  settings: {
    eventUniversalIdentifier: MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER,
    outputSchema: {},
  },
};

const FILTERED_TRIGGER: WorkflowAppEventTrigger = {
  ...DEFAULT_TRIGGER,
  settings: {
    ...DEFAULT_TRIGGER.settings,
    filter: {
      stepFilterGroups: [
        { id: 'filter-group-id', logicalOperator: StepLogicalOperator.AND },
      ],
      stepFilters: [
        {
          id: 'filter-id',
          type: 'string',
          stepOutputKey: '{{trigger.properties.accountHandle}}',
          operand: ViewFilterOperand.IS,
          value: 'alice',
          stepFilterGroupId: 'filter-group-id',
        },
      ],
    },
  },
};

const CONNECTION_TRIGGER: WorkflowAppEventTrigger = {
  name: 'Account message received',
  type: 'APP_EVENT',
  settings: {
    eventUniversalIdentifier:
      CONNECTION_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER,
    connectedAccountId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    outputSchema: {},
  },
};

const onTriggerUpdate = fn();

const meta: Meta<typeof WorkflowEditTriggerAppEventForm> = {
  title: 'Modules/Workflow/Triggers/AppEvent/EditTrigger',
  component: WorkflowEditTriggerAppEventForm,
  parameters: {
    msw: {
      handlers: [
        graphql.query('FindManyEventMetadata', () =>
          HttpResponse.json({
            data: {
              findManyEventMetadata: [
                {
                  __typename: 'EventMetadata',
                  id: 'message-received-id',
                  universalIdentifier:
                    MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER,
                  applicationId: 'application-id',
                  name: 'messageReceived',
                  label: 'Message received',
                  description: null,
                  icon: null,
                  supportsTriggers: true,
                  canStartTrigger: true,
                  schema: {
                    type: 'object',
                    properties: {
                      accountHandle: { type: 'string', label: 'Account' },
                    },
                  },
                },
                {
                  __typename: 'EventMetadata',
                  id: 'account-message-received-id',
                  universalIdentifier:
                    CONNECTION_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER,
                  applicationId: 'application-id',
                  name: 'accountMessageReceived',
                  label: 'Account message received',
                  description: null,
                  icon: null,
                  supportsTriggers: true,
                  canStartTrigger: true,
                  schema: {
                    type: 'object',
                    properties: {
                      connectedAccountId: {
                        type: 'string',
                        format: 'connection',
                      },
                    },
                    required: ['connectedAccountId'],
                  },
                },
              ],
            },
          }),
        ),
        ...graphqlMocks.handlers,
      ],
    },
  },
  args: {
    trigger: DEFAULT_TRIGGER,
    triggerOptions: { onTriggerUpdate },
  },
  decorators: [
    WorkflowStepActionDrawerDecorator,
    WorkflowStepDecorator,
    ComponentDecorator,
    ObjectMetadataItemsDecorator,
    ToastDecorator,
    MemoryRouterDecorator,
    WorkspaceDecorator,
  ],
};

export default meta;

type Story = StoryObj<typeof WorkflowEditTriggerAppEventForm>;

export const AddFirstCondition: Story = {
  play: async ({ canvasElement }) => {
    onTriggerUpdate.mockClear();
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Add first filter' }),
    );

    await waitFor(() => {
      expect(onTriggerUpdate).toHaveBeenCalledWith({
        ...DEFAULT_TRIGGER,
        settings: {
          ...DEFAULT_TRIGGER.settings,
          filter: {
            stepFilterGroups: [
              expect.objectContaining({
                logicalOperator: StepLogicalOperator.AND,
              }),
            ],
            stepFilters: [expect.objectContaining({ value: '' })],
          },
        },
      });
    });
  },
};

export const WithCondition: Story = {
  args: { trigger: FILTERED_TRIGGER },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Conditions')).toBeVisible();
    expect(await canvas.findByText('alice')).toBeVisible();
  },
};

export const ReadOnly: Story = {
  args: { trigger: FILTERED_TRIGGER, triggerOptions: { readonly: true } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('alice')).toBeVisible();
    expect(
      canvas.queryByRole('button', { name: 'Add filter rule' }),
    ).not.toBeInTheDocument();
  },
};

export const BoundToAnotherMemberAccount: Story = {
  args: { trigger: CONNECTION_TRIGGER, triggerOptions: { readonly: true } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Account')).toBeVisible();
    expect(await canvas.findByText("Another member's account")).toBeVisible();
  },
};
