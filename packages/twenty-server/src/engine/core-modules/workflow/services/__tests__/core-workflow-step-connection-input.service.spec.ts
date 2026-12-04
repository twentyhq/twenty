import { ConnectedAccountProvider } from 'twenty-shared/types';
import { WorkflowActionType } from 'twenty-shared/workflow';

import { CoreWorkflowStepConnectionInputService } from 'src/engine/core-modules/workflow/services/core-workflow-step-connection-input.service';
import { WorkflowVersionStepException } from 'src/modules/workflow/common/exceptions/workflow-version-step.exception';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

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
                connectionProviderName: 'linkedin',
              },
            },
          },
        },
      },
    ],
  },
};

jest.mock(
  'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util',
  () => ({
    findFlatEntityByIdInFlatEntityMaps: ({
      flatEntityId,
    }: {
      flatEntityId: string;
    }) => (flatEntityId === LOGIC_FUNCTION_ID ? LOGIC_FUNCTION : undefined),
  }),
);

const buildStep = (
  sender: unknown,
  logicFunctionId = LOGIC_FUNCTION_ID,
): WorkflowAction =>
  ({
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
        logicFunctionInput: { options: { sender } },
      },
    },
  }) as WorkflowAction;

const buildService = ({
  connectedAccount,
  connectionProviderName = 'linkedin',
}: {
  connectedAccount: Record<string, unknown> | null;
  connectionProviderName?: string;
}) => {
  const connectedAccountRepository = {
    findOne: jest.fn().mockResolvedValue(connectedAccount),
  };
  const connectionProviderRepository = {
    findOne: jest
      .fn()
      .mockResolvedValue({ id: 'provider-id', name: connectionProviderName }),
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

const USER_ACCOUNT = {
  id: CONNECTION_ID,
  scope: 'USER',
  userWorkspaceId: REQUESTER_ID,
  connectionProviderId: 'provider-id',
};

describe('CoreWorkflowStepConnectionInputService', () => {
  it('accepts the requester own connection', async () => {
    const { service, connectedAccountRepository } = buildService({
      connectedAccount: USER_ACCOUNT,
    });

    await expect(
      service.assertNewConnectionInputsAreUsableOrThrow({
        workspaceId: WORKSPACE_ID,
        previousSteps: [buildStep('')],
        steps: [buildStep(CONNECTION_ID)],
        requesterUserWorkspaceId: REQUESTER_ID,
      }),
    ).resolves.toBeUndefined();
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

  it('accepts a connection shared with the workspace', async () => {
    const { service } = buildService({
      connectedAccount: {
        ...USER_ACCOUNT,
        scope: 'WORKSPACE',
        userWorkspaceId: null,
      },
    });

    await expect(
      service.assertNewConnectionInputsAreUsableOrThrow({
        workspaceId: WORKSPACE_ID,
        previousSteps: null,
        steps: [buildStep(CONNECTION_ID)],
        requesterUserWorkspaceId: null,
      }),
    ).resolves.toBeUndefined();
  });

  it("rejects another member's personal connection", async () => {
    const { service } = buildService({
      connectedAccount: { ...USER_ACCOUNT, userWorkspaceId: 'someone-else' },
    });

    await expect(
      service.assertNewConnectionInputsAreUsableOrThrow({
        workspaceId: WORKSPACE_ID,
        previousSteps: null,
        steps: [buildStep(CONNECTION_ID)],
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
      connectionProviderName: 'whatsapp',
    });

    for (const service of [unknownAccountService, otherProviderService]) {
      await expect(
        service.assertNewConnectionInputsAreUsableOrThrow({
          workspaceId: WORKSPACE_ID,
          previousSteps: null,
          steps: [buildStep(CONNECTION_ID)],
          requesterUserWorkspaceId: REQUESTER_ID,
        }),
      ).rejects.toBeInstanceOf(WorkflowVersionStepException);
    }
  });

  it('rejects a variable in a connection input', async () => {
    const { service } = buildService({ connectedAccount: USER_ACCOUNT });

    await expect(
      service.assertNewConnectionInputsAreUsableOrThrow({
        workspaceId: WORKSPACE_ID,
        previousSteps: null,
        steps: [buildStep('{{trigger.connectionId}}')],
        requesterUserWorkspaceId: REQUESTER_ID,
      }),
    ).rejects.toBeInstanceOf(WorkflowVersionStepException);
  });

  it('skips a connection the step already held', async () => {
    const { service, connectedAccountRepository } = buildService({
      connectedAccount: null,
    });

    await expect(
      service.assertNewConnectionInputsAreUsableOrThrow({
        workspaceId: WORKSPACE_ID,
        previousSteps: [buildStep(CONNECTION_ID)],
        steps: [buildStep(CONNECTION_ID)],
        requesterUserWorkspaceId: REQUESTER_ID,
      }),
    ).resolves.toBeUndefined();
    expect(connectedAccountRepository.findOne).not.toHaveBeenCalled();
  });

  it('rejects a new function id that is a variable', async () => {
    const { service, connectedAccountRepository } = buildService({
      connectedAccount: USER_ACCOUNT,
    });

    await expect(
      service.assertNewConnectionInputsAreUsableOrThrow({
        workspaceId: WORKSPACE_ID,
        previousSteps: [buildStep('')],
        steps: [buildStep(CONNECTION_ID, '{{trigger.logicFunctionId}}')],
        requesterUserWorkspaceId: REQUESTER_ID,
      }),
    ).rejects.toBeInstanceOf(WorkflowVersionStepException);
    expect(connectedAccountRepository.findOne).not.toHaveBeenCalled();
  });
});
