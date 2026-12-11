import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { isDefined } from 'twenty-shared/utils';
import { WorkflowActionType } from 'twenty-shared/workflow';

import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { WorkflowConnectedAccountAccessService } from 'src/modules/workflow/common/services/workflow-connected-account-access.service';
import { WorkflowTriggerType } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const WORKSPACE_ID = 'workspace-id';
const WORKFLOW_APPLICATION_ID = 'workflow-application-id';
const APPLICATION_ID = 'application-id';
const ACTING_USER_WORKSPACE_ID = 'acting-user-workspace-id';
const ACCOUNT_ID = '20202020-0000-4000-8000-000000000001';
const MISSING_ACCOUNT_ID = '20202020-0000-4000-8000-000000000002';
const EVENT_UNIVERSAL_IDENTIFIER = 'event-universal-identifier';
const LOGIC_FUNCTION_ID = 'logic-function-id';

type ConnectedAccountRow = Pick<
  ConnectedAccountEntity,
  'id' | 'applicationId' | 'scope' | 'userWorkspaceId' | 'archivedAt'
>;

const buildAccount = (
  overrides: Partial<ConnectedAccountRow> = {},
): ConnectedAccountRow => ({
  id: ACCOUNT_ID,
  applicationId: APPLICATION_ID,
  scope: 'USER',
  userWorkspaceId: ACTING_USER_WORKSPACE_ID,
  archivedAt: null,
  ...overrides,
});

const FLAT_ENTITY_MAPS = {
  flatEventMetadataMaps: {
    byUniversalIdentifier: {
      [EVENT_UNIVERSAL_IDENTIFIER]: {
        applicationId: APPLICATION_ID,
        schema: { properties: { accountId: { format: 'connection' } } },
      },
    },
  },
  flatLogicFunctionMaps: {
    universalIdentifierById: { [LOGIC_FUNCTION_ID]: LOGIC_FUNCTION_ID },
    byUniversalIdentifier: {
      [LOGIC_FUNCTION_ID]: {
        applicationId: APPLICATION_ID,
        workflowActionTriggerSettings: {
          inputSchema: [
            {
              type: 'object',
              properties: {
                accountId: { type: 'string', format: 'connection' },
              },
            },
          ],
        },
      },
    },
  },
};

const buildService = async (connectedAccounts: ConnectedAccountRow[]) => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      WorkflowConnectedAccountAccessService,
      {
        provide: getRepositoryToken(ConnectedAccountEntity),
        useValue: { find: jest.fn().mockResolvedValue(connectedAccounts) },
      },
      {
        provide: WorkspaceManyOrAllFlatEntityMapsCacheService,
        useValue: {
          getOrRecomputeManyOrAllFlatEntityMaps: jest
            .fn()
            .mockResolvedValue(FLAT_ENTITY_MAPS),
        },
      },
    ],
  }).compile();

  return moduleRef.get(WorkflowConnectedAccountAccessService);
};

const areUsable = ({
  service,
  connectedAccountIds,
  userWorkspaceId = ACTING_USER_WORKSPACE_ID,
  consentedConnectedAccountIds,
}: {
  service: WorkflowConnectedAccountAccessService;
  connectedAccountIds: string[];
  userWorkspaceId?: string | null;
  consentedConnectedAccountIds?: string[];
}) =>
  service.areConnectedAccountsUsable({
    workspaceId: WORKSPACE_ID,
    connectedAccountIds,
    applicationId: APPLICATION_ID,
    userWorkspaceId,
    consentedConnectedAccountIds,
  });

const buildTrigger = (connectedAccountId?: string) => ({
  name: 'Message received',
  type: WorkflowTriggerType.APP_EVENT as const,
  settings: {
    eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
    connectedAccountId,
    outputSchema: {},
  },
});

const buildLogicFunctionStep = (accountId: string) => ({
  id: 'step-id',
  name: 'Send message',
  type: WorkflowActionType.LOGIC_FUNCTION as const,
  valid: true,
  settings: {
    input: {
      logicFunctionId: LOGIC_FUNCTION_ID,
      logicFunctionInput: { accountId },
    },
    outputSchema: {},
    errorHandlingOptions: {
      retryOnFailure: { value: 0 },
      continueOnFailure: { value: false },
    },
  },
});

const assertVersion = ({
  service,
  connectedAccountId,
  stepAccountId,
  isTriggerConnectedAccountRequired = true,
}: {
  service: WorkflowConnectedAccountAccessService;
  connectedAccountId?: string;
  stepAccountId?: string;
  isTriggerConnectedAccountRequired?: boolean;
}) =>
  service.assertVersionConnectedAccountsAreUsableOrThrow({
    workspaceId: WORKSPACE_ID,
    workflow: { id: 'workflow-id', applicationId: WORKFLOW_APPLICATION_ID },
    trigger: buildTrigger(connectedAccountId),
    steps: isDefined(stepAccountId)
      ? [buildLogicFunctionStep(stepAccountId)]
      : [],
    userWorkspaceId: ACTING_USER_WORKSPACE_ID,
    isTriggerConnectedAccountRequired,
  });

describe('WorkflowConnectedAccountAccessService', () => {
  describe('areConnectedAccountsUsable', () => {
    it.each([
      {
        title: 'a workspace account of the application',
        connectedAccount: buildAccount({
          scope: 'WORKSPACE',
          userWorkspaceId: 'other-member',
        }),
      },
      {
        title: 'a personal account of the acting member',
        connectedAccount: buildAccount(),
      },
    ])('accepts $title', async ({ connectedAccount }) => {
      const service = await buildService([connectedAccount]);

      expect(
        await areUsable({ service, connectedAccountIds: [ACCOUNT_ID] }),
      ).toBe(true);
    });

    it.each([
      {
        title: 'another member personal account',
        connectedAccount: buildAccount({ userWorkspaceId: 'other-member' }),
      },
      {
        title: 'an account of another application',
        connectedAccount: buildAccount({
          applicationId: 'other-application',
        }),
      },
      {
        title: 'an archived account',
        connectedAccount: buildAccount({ archivedAt: new Date() }),
      },
    ])('rejects $title', async ({ connectedAccount }) => {
      const service = await buildService([connectedAccount]);

      expect(
        await areUsable({ service, connectedAccountIds: [ACCOUNT_ID] }),
      ).toBe(false);
    });

    it('accepts a personal account written into the workflow for an automatic run', async () => {
      const service = await buildService([
        buildAccount({ userWorkspaceId: 'other-member' }),
      ]);

      expect(
        await areUsable({
          service,
          connectedAccountIds: [ACCOUNT_ID],
          userWorkspaceId: null,
          consentedConnectedAccountIds: [ACCOUNT_ID],
        }),
      ).toBe(true);
    });

    it('rejects a value that is not an id', async () => {
      const service = await buildService([]);

      expect(
        await areUsable({ service, connectedAccountIds: ['not-an-id'] }),
      ).toBe(false);
    });

    it('rejects an unknown account', async () => {
      const service = await buildService([]);

      expect(
        await areUsable({
          service,
          connectedAccountIds: [MISSING_ACCOUNT_ID],
        }),
      ).toBe(false);
    });
  });

  describe('assertVersionConnectedAccountsAreUsableOrThrow', () => {
    it('accepts a trigger and a step on the acting member account', async () => {
      const service = await buildService([buildAccount()]);

      await expect(
        assertVersion({
          service,
          connectedAccountId: ACCOUNT_ID,
          stepAccountId: ACCOUNT_ID,
        }),
      ).resolves.toBeUndefined();
    });

    it('rejects a trigger on another member personal account', async () => {
      const service = await buildService([
        buildAccount({ userWorkspaceId: 'other-member' }),
      ]);

      await expect(
        assertVersion({ service, connectedAccountId: ACCOUNT_ID }),
      ).rejects.toThrow('has no account usable by the acting member');
    });

    it('rejects a step on another member personal account', async () => {
      const service = await buildService([
        buildAccount({ userWorkspaceId: 'other-member' }),
      ]);

      await expect(
        assertVersion({
          service,
          connectedAccountId: undefined,
          stepAccountId: ACCOUNT_ID,
          isTriggerConnectedAccountRequired: false,
        }),
      ).rejects.toThrow('uses an account the acting member cannot use');
    });

    it('requires a trigger account only when asked to', async () => {
      const service = await buildService([]);

      await expect(
        assertVersion({ service, isTriggerConnectedAccountRequired: false }),
      ).resolves.toBeUndefined();
      await expect(assertVersion({ service })).rejects.toThrow(
        'has no account usable by the acting member',
      );
    });
  });
});
