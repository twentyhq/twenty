import { ConnectedAccountProvider } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { WorkflowActionType } from 'twenty-shared/workflow';

import { CoreWorkflowStepConnectionInputService } from 'src/engine/core-modules/workflow/services/core-workflow-step-connection-input.service';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { WorkflowVersionStepException } from 'src/modules/workflow/common/exceptions/workflow-version-step.exception';
import { isWorkflowLogicFunctionAction } from 'src/modules/workflow/workflow-executor/workflow-actions/logic-function/guards/is-workflow-logic-function-action.guard';
import {
  type WorkflowAction,
  type WorkflowLogicFunctionAction,
} from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

const WORKSPACE_ID = 'workspace-id';
const APPLICATION_ID = 'application-id';
const LOGIC_FUNCTION_ID = '20202020-0000-4000-8000-0000000000f1';
const REQUESTER_ID = 'requester-user-workspace-id';
const CONNECTION_ID = '20202020-0000-4000-8000-000000000001';

const LOGIC_FUNCTION = {
  id: LOGIC_FUNCTION_ID,
  applicationId: APPLICATION_ID,
  workflowActionTriggerSettings: {
    inputSchema: [
      {
        type: 'object',
        properties: {
          options: {
            type: 'object',
            properties: {
              sender: {
                type: 'connection',
                connectionProviderUniversalIdentifier: 'linkedin',
              },
              fallbackSender: {
                type: 'connection',
                connectionProviderUniversalIdentifier: 'whatsapp',
              },
            },
          },
        },
      },
    ],
  },
};

const mockFindFlatLogicFunction = jest.fn(
  ({ flatEntityId }: { flatEntityId: string }): unknown =>
    flatEntityId === LOGIC_FUNCTION_ID ? LOGIC_FUNCTION : undefined,
);

jest.mock(
  'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util',
  () => ({
    findFlatEntityByIdInFlatEntityMaps: (args: { flatEntityId: string }) =>
      mockFindFlatLogicFunction(args),
  }),
);

const buildStep = ({
  sender,
  message = 'Hello',
  logicFunctionId = LOGIC_FUNCTION_ID,
  approvedConnectionIds,
}: {
  sender: string;
  message?: string;
  logicFunctionId?: string;
  approvedConnectionIds?: string[];
}): WorkflowLogicFunctionAction => ({
  id: 'step-id',
  name: 'Send',
  type: WorkflowActionType.LOGIC_FUNCTION,
  valid: true,
  settings: {
    outputSchema: {},
    errorHandlingOptions: {
      continueOnFailure: { value: false },
      retryOnFailure: { value: 0 },
    },
    input: {
      logicFunctionId,
      logicFunctionInput: { message, options: { sender } },
    },
    approvedConnectionIds,
  },
});

type ConnectedAccountFixture = Pick<
  ConnectedAccountEntity,
  'id' | 'scope' | 'userWorkspaceId' | 'connectionProviderId'
>;

const buildService = ({
  connectedAccount,
  connectionProviderUniversalIdentifier = 'linkedin',
}: {
  connectedAccount: ConnectedAccountFixture | null;
  connectionProviderUniversalIdentifier?: string;
}) => {
  const connectedAccountRepository = {
    findOne: jest.fn().mockResolvedValue(connectedAccount),
  };
  const connectionProviderRepository = {
    findOne: jest.fn().mockResolvedValue({
      id: 'provider-id',
      universalIdentifier: connectionProviderUniversalIdentifier,
    }),
  };
  const flatEntityMapsCacheService = {
    getOrRecomputeManyOrAllFlatEntityMaps: jest
      .fn()
      .mockResolvedValue({ flatLogicFunctionMaps: {} }),
  };

  const service = new CoreWorkflowStepConnectionInputService(
    flatEntityMapsCacheService as never,
    connectedAccountRepository as never,
    connectionProviderRepository as never,
  );

  return { service, connectedAccountRepository };
};

const USER_ACCOUNT: ConnectedAccountFixture = {
  id: CONNECTION_ID,
  scope: 'USER',
  userWorkspaceId: REQUESTER_ID,
  connectionProviderId: 'provider-id',
};

const getApprovedConnectionIds = (steps: WorkflowAction[] | null) => {
  const step = steps?.[0];

  return isDefined(step) && isWorkflowLogicFunctionAction(step)
    ? step.settings.approvedConnectionIds
    : undefined;
};

describe('CoreWorkflowStepConnectionInputService', () => {
  it('approves the requester own connection', async () => {
    const { service, connectedAccountRepository } = buildService({
      connectedAccount: USER_ACCOUNT,
    });

    const steps = await service.approveConnectionInputsOrThrow({
      workspaceId: WORKSPACE_ID,
      previousSteps: [buildStep({ sender: '' })],
      steps: [buildStep({ sender: CONNECTION_ID })],
      requesterUserWorkspaceId: REQUESTER_ID,
    });

    expect(getApprovedConnectionIds(steps)).toEqual([CONNECTION_ID]);
    expect(connectedAccountRepository.findOne).toHaveBeenCalledTimes(1);
    expect(connectedAccountRepository.findOne).toHaveBeenCalledWith({
      where: {
        id: CONNECTION_ID,
        workspaceId: WORKSPACE_ID,
        applicationId: APPLICATION_ID,
        provider: ConnectedAccountProvider.APP,
      },
    });
  });

  it('approves a connection shared with the workspace', async () => {
    const { service } = buildService({
      connectedAccount: { ...USER_ACCOUNT, scope: 'WORKSPACE' },
    });

    const steps = await service.approveConnectionInputsOrThrow({
      workspaceId: WORKSPACE_ID,
      previousSteps: null,
      steps: [buildStep({ sender: CONNECTION_ID })],
      requesterUserWorkspaceId: null,
    });

    expect(getApprovedConnectionIds(steps)).toEqual([CONNECTION_ID]);
  });

  it("rejects another member's personal connection", async () => {
    const { service } = buildService({
      connectedAccount: { ...USER_ACCOUNT, userWorkspaceId: 'someone-else' },
    });

    await expect(
      service.approveConnectionInputsOrThrow({
        workspaceId: WORKSPACE_ID,
        previousSteps: null,
        steps: [buildStep({ sender: CONNECTION_ID })],
        requesterUserWorkspaceId: REQUESTER_ID,
      }),
    ).rejects.toBeInstanceOf(WorkflowVersionStepException);
  });

  it('rejects a connection of another application or provider', async () => {
    const { service: unknownAccountService } = buildService({
      connectedAccount: null,
    });
    const { service: otherProviderService } = buildService({
      connectedAccount: USER_ACCOUNT,
      connectionProviderUniversalIdentifier: 'whatsapp',
    });

    for (const service of [unknownAccountService, otherProviderService]) {
      await expect(
        service.approveConnectionInputsOrThrow({
          workspaceId: WORKSPACE_ID,
          previousSteps: null,
          steps: [buildStep({ sender: CONNECTION_ID })],
          requesterUserWorkspaceId: REQUESTER_ID,
        }),
      ).rejects.toBeInstanceOf(WorkflowVersionStepException);
    }
  });

  it('rejects a value for a connection input that names no provider', async () => {
    mockFindFlatLogicFunction.mockReturnValueOnce({
      ...LOGIC_FUNCTION,
      workflowActionTriggerSettings: {
        inputSchema: [
          {
            type: 'object',
            properties: {
              options: {
                type: 'object',
                properties: { sender: { type: 'connection' } },
              },
            },
          },
        ],
      },
    });
    const { service } = buildService({ connectedAccount: USER_ACCOUNT });

    await expect(
      service.approveConnectionInputsOrThrow({
        workspaceId: WORKSPACE_ID,
        previousSteps: null,
        steps: [buildStep({ sender: CONNECTION_ID })],
        requesterUserWorkspaceId: REQUESTER_ID,
      }),
    ).rejects.toBeInstanceOf(WorkflowVersionStepException);
  });

  it('rejects a variable in a connection input', async () => {
    const { service } = buildService({ connectedAccount: USER_ACCOUNT });

    await expect(
      service.approveConnectionInputsOrThrow({
        workspaceId: WORKSPACE_ID,
        previousSteps: null,
        steps: [buildStep({ sender: '{{trigger.connectionId}}' })],
        requesterUserWorkspaceId: REQUESTER_ID,
      }),
    ).rejects.toBeInstanceOf(WorkflowVersionStepException);
  });

  it('keeps a connection the step already had approved without checking it again', async () => {
    const { service, connectedAccountRepository } = buildService({
      connectedAccount: null,
    });

    const steps = await service.approveConnectionInputsOrThrow({
      workspaceId: WORKSPACE_ID,
      previousSteps: [
        buildStep({
          sender: CONNECTION_ID,
          approvedConnectionIds: [CONNECTION_ID],
        }),
      ],
      steps: [buildStep({ sender: CONNECTION_ID })],
      requesterUserWorkspaceId: REQUESTER_ID,
    });

    expect(getApprovedConnectionIds(steps)).toEqual([CONNECTION_ID]);
    expect(connectedAccountRepository.findOne).not.toHaveBeenCalled();
  });

  it('re-checks an approved connection moved to a field of another provider', async () => {
    const { service } = buildService({ connectedAccount: USER_ACCOUNT });
    const step = buildStep({ sender: CONNECTION_ID });

    await expect(
      service.approveConnectionInputsOrThrow({
        workspaceId: WORKSPACE_ID,
        previousSteps: [
          buildStep({
            sender: CONNECTION_ID,
            approvedConnectionIds: [CONNECTION_ID],
          }),
        ],
        steps: [
          {
            ...step,
            settings: {
              ...step.settings,
              input: {
                ...step.settings.input,
                logicFunctionInput: {
                  options: {
                    sender: CONNECTION_ID,
                    fallbackSender: CONNECTION_ID,
                  },
                },
              },
            },
          },
        ],
        requesterUserWorkspaceId: REQUESTER_ID,
      }),
    ).rejects.toBeInstanceOf(WorkflowVersionStepException);
  });

  it('rejects a variable on an object enclosing a connection input', async () => {
    const { service } = buildService({ connectedAccount: USER_ACCOUNT });
    const step = buildStep({ sender: CONNECTION_ID });

    await expect(
      service.approveConnectionInputsOrThrow({
        workspaceId: WORKSPACE_ID,
        previousSteps: null,
        steps: [
          {
            ...step,
            settings: {
              ...step.settings,
              input: {
                ...step.settings.input,
                logicFunctionInput: { options: '{{trigger.options}}' },
              },
            },
          },
        ],
        requesterUserWorkspaceId: REQUESTER_ID,
      }),
    ).rejects.toBeInstanceOf(WorkflowVersionStepException);
  });

  it('does not check or approve an unapproved value of a step left as is', async () => {
    const { service, connectedAccountRepository } = buildService({
      connectedAccount: USER_ACCOUNT,
    });

    const steps = await service.approveConnectionInputsOrThrow({
      workspaceId: WORKSPACE_ID,
      previousSteps: [buildStep({ sender: CONNECTION_ID })],
      steps: [buildStep({ sender: CONNECTION_ID })],
      requesterUserWorkspaceId: null,
    });

    expect(getApprovedConnectionIds(steps)).toBeUndefined();
    expect(connectedAccountRepository.findOne).not.toHaveBeenCalled();
  });

  it('checks an unapproved value once its step is edited', async () => {
    const { service } = buildService({
      connectedAccount: { ...USER_ACCOUNT, userWorkspaceId: 'someone-else' },
    });

    await expect(
      service.approveConnectionInputsOrThrow({
        workspaceId: WORKSPACE_ID,
        previousSteps: [buildStep({ sender: CONNECTION_ID })],
        steps: [buildStep({ sender: CONNECTION_ID, message: 'Hi again' })],
        requesterUserWorkspaceId: REQUESTER_ID,
      }),
    ).rejects.toBeInstanceOf(WorkflowVersionStepException);
  });

  it('leaves approved ids out of a step without connections', async () => {
    const { service } = buildService({ connectedAccount: USER_ACCOUNT });

    const steps = await service.approveConnectionInputsOrThrow({
      workspaceId: WORKSPACE_ID,
      previousSteps: null,
      steps: [
        buildStep({ sender: '', approvedConnectionIds: [CONNECTION_ID] }),
      ],
      requesterUserWorkspaceId: REQUESTER_ID,
    });

    expect(steps?.[0]?.settings).not.toHaveProperty('approvedConnectionIds');
  });

  it('ignores approved ids sent by the caller', async () => {
    const { service } = buildService({
      connectedAccount: { ...USER_ACCOUNT, userWorkspaceId: 'someone-else' },
    });

    await expect(
      service.approveConnectionInputsOrThrow({
        workspaceId: WORKSPACE_ID,
        previousSteps: null,
        steps: [
          buildStep({
            sender: CONNECTION_ID,
            approvedConnectionIds: [CONNECTION_ID],
          }),
        ],
        requesterUserWorkspaceId: REQUESTER_ID,
      }),
    ).rejects.toBeInstanceOf(WorkflowVersionStepException);
  });

  it('rejects a new function id that is a variable', async () => {
    const { service, connectedAccountRepository } = buildService({
      connectedAccount: USER_ACCOUNT,
    });

    await expect(
      service.approveConnectionInputsOrThrow({
        workspaceId: WORKSPACE_ID,
        previousSteps: [buildStep({ sender: '' })],
        steps: [
          buildStep({
            sender: CONNECTION_ID,
            logicFunctionId: '{{trigger.logicFunctionId}}',
          }),
        ],
        requesterUserWorkspaceId: REQUESTER_ID,
      }),
    ).rejects.toBeInstanceOf(WorkflowVersionStepException);
    expect(connectedAccountRepository.findOne).not.toHaveBeenCalled();
  });
});
