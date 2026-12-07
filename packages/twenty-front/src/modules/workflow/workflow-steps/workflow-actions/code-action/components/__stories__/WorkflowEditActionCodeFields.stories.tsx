import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { WorkflowEditActionCodeFields } from '@/workflow/workflow-steps/workflow-actions/code-action/components/WorkflowEditActionCodeFields';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { graphql, HttpResponse } from 'msw';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';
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
