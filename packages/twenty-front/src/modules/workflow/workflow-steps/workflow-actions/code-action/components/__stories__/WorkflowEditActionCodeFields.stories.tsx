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

export const TextInputWithPlaceholder: Story = {
  args: {
    functionInput: { recipient: '', note: '' },
    inputSchema: [
      {
        type: 'object',
        properties: {
          recipient: {
            type: 'string',
            label: 'Recipient',
            placeholder: 'e.g. john-ternus',
          },
          note: { type: 'string', label: 'Note' },
        },
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByText('Recipient');

    // The editor draws its placeholder from this attribute, so no text node holds it
    await waitFor(() => {
      const placeholders = Array.from(
        canvasElement.querySelectorAll('[data-placeholder]'),
      ).map((element) => element.getAttribute('data-placeholder'));

      expect(placeholders).toEqual(['e.g. john-ternus', 'Enter value']);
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
