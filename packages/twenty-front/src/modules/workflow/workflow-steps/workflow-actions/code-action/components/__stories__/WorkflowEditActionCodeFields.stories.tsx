import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { WorkflowEditActionCodeFields } from '@/workflow/workflow-steps/workflow-actions/code-action/components/WorkflowEditActionCodeFields';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { graphql, HttpResponse } from 'msw';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { WorkflowStepDecorator } from '~/testing/decorators/WorkflowStepDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';

const meta: Meta<typeof WorkflowEditActionCodeFields> = {
  title: 'Modules/Workflow/Actions/Code/Fields',
  component: WorkflowEditActionCodeFields,
  decorators: [
    ComponentDecorator,
    ObjectMetadataItemsDecorator,
    WorkflowStepDecorator,
    MemoryRouterDecorator,
  ],
  args: {
    functionInput: { channels: ['fax', 'email'] },
    inputSchema: [
      {
        type: 'object',
        properties: {
          channels: {
            type: 'array',
            label: 'Channels',
            items: {
              type: 'string',
              enum: ['email', 'sms'],
            },
          },
        },
      },
    ],
    onInputChange: fn(),
  },
};

export default meta;

type Story = StoryObj<typeof WorkflowEditActionCodeFields>;

export const EnumArrayWithUnknownValue: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Channels' }),
    );

    const picker = within(
      await body.findByRole('dialog', { name: 'Channels' }),
    );

    expect(await picker.findByRole('button', { name: 'fax' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await userEvent.click(picker.getByRole('button', { name: 'email' }));

    await waitFor(() => {
      expect(args.onInputChange).toHaveBeenCalledTimes(1);
      expect(args.onInputChange).toHaveBeenLastCalledWith(
        ['fax'],
        ['channels'],
      );
    });
  },
};

export const DynamicEnumWithSingleOption: Story = {
  args: {
    functionInput: { channelId: null },
    inputSchema: [
      {
        type: 'object',
        properties: {
          channelId: {
            type: 'string',
            label: 'Channel',
            optionsLogicFunctionUniversalIdentifier: 'list-channels',
          },
        },
      },
    ],
  },
  parameters: {
    msw: {
      handlers: [
        graphql.mutation('ExecuteOneLogicFunction', () =>
          HttpResponse.json({
            data: {
              executeOneLogicFunction: {
                __typename: 'LogicFunctionExecutionResult',
                data: [{ value: 'C123', label: 'Sales' }],
                logs: '',
                duration: 1,
                status: 'SUCCESS',
                error: null,
              },
            },
          }),
        ),
        ...graphqlMocks.handlers,
      ],
    },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await canvas.findByText('No Channel');

    jotaiStore.set(metadataStoreState.atomFamily('logicFunctions'), {
      current: [
        { id: 'list-channels-id', universalIdentifier: 'list-channels' },
      ],
      draft: [],
      status: 'up-to-date',
    });

    await userEvent.click(
      await canvas.findByRole('button', { name: 'No Channel' }),
    );
    await userEvent.click(await body.findByText('Sales'));

    await waitFor(() => {
      expect(args.onInputChange).toHaveBeenLastCalledWith('C123', [
        'channelId',
      ]);
    });
  },
};

export const DynamicEnumOptionsPerField: Story = {
  args: DynamicEnumWithSingleOption.args,
  render: (args) => (
    <>
      <WorkflowEditActionCodeFields
        {...args}
        functionInput={{ team: 'Sales', channelId: null }}
      />
      <WorkflowEditActionCodeFields
        {...args}
        functionInput={{ team: 'Support', channelId: null }}
      />
    </>
  ),
  parameters: {
    msw: {
      handlers: [
        graphql.mutation('ExecuteOneLogicFunction', ({ variables }) =>
          HttpResponse.json({
            data: {
              executeOneLogicFunction: {
                __typename: 'LogicFunctionExecutionResult',
                data: [`${variables.input.payload.team} channel`],
                logs: '',
                duration: 1,
                status: 'SUCCESS',
                error: null,
              },
            },
          }),
        ),
        ...graphqlMocks.handlers,
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await canvas.findAllByText('No Channel');

    jotaiStore.set(metadataStoreState.atomFamily('logicFunctions'), {
      current: [
        { id: 'list-channels-id', universalIdentifier: 'list-channels' },
      ],
      draft: [],
      status: 'up-to-date',
    });

    await waitFor(() => {
      expect(
        canvas.getAllByRole('button', { name: 'No Channel' }),
      ).toHaveLength(2);
    });

    const [salesChannelSelect, supportChannelSelect] = canvas.getAllByRole(
      'button',
      { name: 'No Channel' },
    );

    await userEvent.click(salesChannelSelect);
    expect(await body.findByText('Sales channel')).toBeVisible();
    expect(body.queryByText('Support channel')).not.toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    await userEvent.click(supportChannelSelect);
    expect(await body.findByText('Support channel')).toBeVisible();
    expect(body.queryByText('Sales channel')).not.toBeInTheDocument();
  },
};

export const DynamicEnumWithDefaultOption: Story = {
  args: DynamicEnumWithSingleOption.args,
  parameters: {
    msw: {
      handlers: [
        graphql.mutation('ExecuteOneLogicFunction', () =>
          HttpResponse.json({
            data: {
              executeOneLogicFunction: {
                __typename: 'LogicFunctionExecutionResult',
                data: [
                  { value: 'C123', label: 'Sales' },
                  { value: 'C456', label: 'Support', isDefault: true },
                ],
                logs: '',
                duration: 1,
                status: 'SUCCESS',
                error: null,
              },
            },
          }),
        ),
        ...graphqlMocks.handlers,
      ],
    },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await canvas.findByText('No Channel');

    jotaiStore.set(metadataStoreState.atomFamily('logicFunctions'), {
      current: [
        { id: 'list-channels-id', universalIdentifier: 'list-channels' },
      ],
      draft: [],
      status: 'up-to-date',
    });

    expect(await canvas.findByText('Support')).toBeVisible();
    expect(args.onInputChange).toHaveBeenLastCalledWith('C456', ['channelId']);
  },
};

export const DynamicEnumKeepsStoredValueOverDefaultOption: Story = {
  args: {
    ...DynamicEnumWithSingleOption.args,
    functionInput: { channelId: 'C123' },
  },
  parameters: DynamicEnumWithDefaultOption.parameters,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await canvas.findByText('C123');

    jotaiStore.set(metadataStoreState.atomFamily('logicFunctions'), {
      current: [
        { id: 'list-channels-id', universalIdentifier: 'list-channels' },
      ],
      draft: [],
      status: 'up-to-date',
    });

    expect(await canvas.findByText('Sales')).toBeVisible();
    expect(args.onInputChange).not.toHaveBeenCalled();
  },
};

export const DynamicEnumWithCallToAction: Story = {
  args: DynamicEnumWithSingleOption.args,
  parameters: {
    msw: {
      handlers: [
        graphql.mutation('ExecuteOneLogicFunction', () =>
          HttpResponse.json({
            data: {
              executeOneLogicFunction: {
                __typename: 'LogicFunctionExecutionResult',
                data: {
                  options: [],
                  callToAction: {
                    label: 'Add channel',
                    target: '/settings/app-preferences/app-id',
                  },
                },
                logs: '',
                duration: 1,
                status: 'SUCCESS',
                error: null,
              },
            },
          }),
        ),
        ...graphqlMocks.handlers,
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await canvas.findByText('No Channel');

    jotaiStore.set(metadataStoreState.atomFamily('logicFunctions'), {
      current: [
        { id: 'list-channels-id', universalIdentifier: 'list-channels' },
      ],
      draft: [],
      status: 'up-to-date',
    });

    await userEvent.click(
      await canvas.findByRole('button', { name: 'No Channel' }),
    );

    expect(await body.findByText('Add channel')).toBeVisible();
  },
};

export const FilesInput: Story = {
  args: {
    functionInput: {
      attachments: [
        {
          id: '4b1e4f5a-2f3c-4d8e-9a6b-1c2d3e4f5a6b',
          name: 'proposal.pdf',
          size: 1024,
          type: 'pdf',
          createdAt: '2026-12-09T00:00:00.000Z',
        },
      ],
    },
    inputSchema: [
      {
        type: 'object',
        properties: {
          attachments: { type: 'files', label: 'Attachments' },
        },
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Attachments')).toBeVisible();
    expect(await canvas.findByText('proposal.pdf')).toBeVisible();
  },
};

export const FilesInputWithStandaloneVariable: Story = {
  args: {
    functionInput: { attachments: '{{trigger.attachments}}' },
    inputSchema: [
      {
        type: 'object',
        properties: {
          attachments: { type: 'files', label: 'Attachments' },
        },
      },
    ],
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Remove variable' }),
    );

    await waitFor(() => {
      expect(args.onInputChange).toHaveBeenLastCalledWith([], ['attachments']);
    });
  },
};
