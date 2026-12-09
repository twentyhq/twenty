import { type WorkflowLogicFunctionAction } from '@/workflow/types/Workflow';
import { WorkflowEditActionLogicFunction } from '@/workflow/workflow-steps/workflow-actions/logic-function-action/components/WorkflowEditActionLogicFunction';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { graphql, HttpResponse } from 'msw';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { WorkflowStepActionDrawerDecorator } from '~/testing/decorators/WorkflowStepActionDrawerDecorator';
import { WorkflowStepDecorator } from '~/testing/decorators/WorkflowStepDecorator';
import { WorkspaceDecorator } from '~/testing/decorators/WorkspaceDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { getWorkflowNodeIdMock } from '~/testing/mock-data/workflow';

const LOGIC_FUNCTION_ID = '5f0e2a4c-7b1d-4c3e-9a6f-2d8b1c4e7a90';

const DEFAULT_ACTION = {
  id: getWorkflowNodeIdMock(),
  name: 'Send message',
  type: 'LOGIC_FUNCTION',
  valid: true,
  settings: {
    input: {
      logicFunctionId: LOGIC_FUNCTION_ID,
      logicFunctionInput: {},
    },
    outputSchema: {},
    errorHandlingOptions: {
      retryOnFailure: {
        value: 0,
      },
      continueOnFailure: {
        value: false,
      },
    },
  },
} satisfies WorkflowLogicFunctionAction;

const meta: Meta<typeof WorkflowEditActionLogicFunction> = {
  title: 'Modules/Workflow/Actions/LogicFunction/EditAction',
  component: WorkflowEditActionLogicFunction,
  parameters: {
    msw: {
      handlers: [
        graphql.query('FindOneLogicFunction', () =>
          HttpResponse.json({
            data: {
              findOneLogicFunction: {
                __typename: 'LogicFunction',
                id: LOGIC_FUNCTION_ID,
                name: 'send-message',
                description: null,
                runtime: 'nodejs22.x',
                timeoutSeconds: 60,
                executionMode: 'SYNC',
                sourceHandlerPath: 'src/index.ts',
                handlerName: 'main',
                cronTriggerSettings: null,
                databaseEventTriggerSettings: null,
                httpRouteTriggerSettings: null,
                toolTriggerSettings: null,
                workflowActionTriggerSettings: {
                  inputSchema: [
                    {
                      type: 'object',
                      properties: {
                        recipient: { type: 'string', label: 'Recipient' },
                        message: { type: 'string', label: 'Message' },
                      },
                    },
                  ],
                },
                applicationId: null,
                universalIdentifier: LOGIC_FUNCTION_ID,
                canRunOnDemand: true,
                createdAt: '2026-01-01T00:00:00.000Z',
                updatedAt: '2026-01-01T00:00:00.000Z',
              },
            },
          }),
        ),
        ...graphqlMocks.handlers,
      ],
    },
  },
  args: {
    action: DEFAULT_ACTION,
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

type Story = StoryObj<typeof WorkflowEditActionLogicFunction>;

export const KeepsTwoQuickInputChanges: Story = {
  args: {
    actionOptions: {
      onActionUpdate: fn(),
    },
  },
  play: async ({ canvasElement, args }) => {
    const [recipientEditor, messageEditor] = await waitFor(() => {
      const editors = canvasElement.querySelectorAll('.ProseMirror');

      expect(editors.length).toBeGreaterThanOrEqual(2);

      return Array.from(editors);
    });

    await userEvent.type(recipientEditor, 'Ada');
    await userEvent.type(messageEditor, 'Hello');

    if (args.actionOptions.readonly === true) {
      throw new Error('Expected an editable step');
    }

    const { onActionUpdate } = args.actionOptions;

    await waitFor(() => {
      expect(onActionUpdate).toHaveBeenLastCalledWith(
        expect.objectContaining({
          settings: expect.objectContaining({
            input: {
              logicFunctionId: LOGIC_FUNCTION_ID,
              logicFunctionInput: { recipient: 'Ada', message: 'Hello' },
            },
          }),
        }),
      );
    });
  },
};
