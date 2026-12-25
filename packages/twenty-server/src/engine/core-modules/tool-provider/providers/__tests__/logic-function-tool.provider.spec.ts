import { isDefined } from 'twenty-shared/utils';

import { Test } from '@nestjs/testing';

import { ToolCategory } from 'twenty-shared/ai';

import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import { LogicFunctionPermissionService } from 'src/engine/core-modules/logic-function/logic-function-permission/logic-function-permission.service';
import { LogicFunctionToolProvider } from 'src/engine/core-modules/tool-provider/providers/logic-function-tool.provider';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';

const WORKSPACE_ID = 'workspace-id';
const WORKSPACE_CUSTOM_APPLICATION_ID = 'workspace-custom-application-id';

const buildFlatLogicFunction = ({
  name,
  requiredPermissionFlagUniversalIdentifiers,
}: {
  name: string;
  requiredPermissionFlagUniversalIdentifiers: string[] | null;
}) => ({
  id: `${name}-id`,
  universalIdentifier: `${name}-universal-identifier`,
  name,
  description: null,
  applicationId: 'exa-application-id',
  deletedAt: null,
  toolTriggerSettings: {},
  requiredPermissionFlagUniversalIdentifiers,
});

const FLAT_LOGIC_FUNCTIONS = [
  buildFlatLogicFunction({
    name: 'exa_web_search',
    requiredPermissionFlagUniversalIdentifiers: ['exa-flag'],
  }),
  buildFlatLogicFunction({
    name: 'unflagged_lookup',
    requiredPermissionFlagUniversalIdentifiers: null,
  }),
];

type AccessDenial =
  | { type: 'applicationNotAuthorized'; applicationName: string }
  | { type: 'permissionFlagsNotGranted'; permissionFlagLabels: string[] };

const buildProvider = async (
  findAccessDenial: (flatLogicFunction: {
    name: string;
  }) => AccessDenial | undefined = () => undefined,
) => {
  const testingModule = await Test.createTestingModule({
    providers: [
      LogicFunctionToolProvider,
      { provide: LogicFunctionExecutorService, useValue: {} },
      {
        provide: LogicFunctionPermissionService,
        useValue: {
          findInvokableLogicFunctions: jest.fn(
            async ({
              flatLogicFunctions,
            }: {
              flatLogicFunctions: { name: string }[];
            }) =>
              flatLogicFunctions.filter(
                (flatLogicFunction) =>
                  !isDefined(findAccessDenial(flatLogicFunction)),
              ),
          ),
        },
      },
      {
        provide: WorkspaceManyOrAllFlatEntityMapsCacheService,
        useValue: {
          getOrRecomputeManyOrAllFlatEntityMaps: async () => ({
            flatLogicFunctionMaps: {
              byUniversalIdentifier: Object.fromEntries(
                FLAT_LOGIC_FUNCTIONS.map((flatLogicFunction) => [
                  flatLogicFunction.universalIdentifier,
                  flatLogicFunction,
                ]),
              ),
            },
            flatObjectMetadataMaps: { byUniversalIdentifier: {} },
            flatFrontComponentMaps: { byUniversalIdentifier: {} },
          }),
        },
      },
    ],
  }).compile();

  return testingModule.get(LogicFunctionToolProvider);
};

const buildContext = (overrides: Partial<ToolContext> = {}): ToolContext => ({
  workspaceId: WORKSPACE_ID,
  authContext: {
    type: 'user',
    workspace: {
      id: WORKSPACE_ID,
      workspaceCustomApplicationId: WORKSPACE_CUSTOM_APPLICATION_ID,
    },
  } as unknown as WorkspaceAuthContext,
  ...overrides,
});

const getToolLabels = async (
  provider: LogicFunctionToolProvider,
  context: ToolContext,
) =>
  (await provider.generateDescriptors(context, { includeSchemas: false }))
    .map(({ label }) => label)
    .sort();

describe('LogicFunctionToolProvider', () => {
  it('offers a member every app tool their role allows', async () => {
    const provider = await buildProvider();

    await expect(getToolLabels(provider, buildContext())).resolves.toEqual([
      'exa_web_search',
      'unflagged_lookup',
    ]);
  });

  it('hides a tool whose required flag the caller lacks', async () => {
    const provider = await buildProvider(({ name }) =>
      name === 'exa_web_search'
        ? {
            type: 'permissionFlagsNotGranted',
            permissionFlagLabels: ['Use Exa'],
          }
        : undefined,
    );

    await expect(getToolLabels(provider, buildContext())).resolves.toEqual([
      'unflagged_lookup',
    ]);
  });

  it('hides every tool of an application the caller is not authorized for', async () => {
    const provider = await buildProvider(() => ({
      type: 'applicationNotAuthorized',
      applicationName: 'Exa',
    }));

    await expect(getToolLabels(provider, buildContext())).resolves.toEqual([]);
  });

  it('runs the function as the caller, whose auth context carries its limits', async () => {
    const limits: AccessLimit[] = [
      { type: 'agent', agentId: 'inherited-agent-id' },
    ];
    const authContext = { type: 'user', limits } as WorkspaceAuthContext;
    const execute = jest.fn().mockResolvedValue({ data: { done: true } });

    const testingModule = await Test.createTestingModule({
      providers: [
        LogicFunctionToolProvider,
        { provide: LogicFunctionExecutorService, useValue: { execute } },
        { provide: LogicFunctionPermissionService, useValue: {} },
        { provide: WorkspaceManyOrAllFlatEntityMapsCacheService, useValue: {} },
      ],
    }).compile();

    const output = await testingModule.get(LogicFunctionToolProvider).execute({
      descriptor: {
        name: 'enrich',
        label: 'enrich',
        description: 'Enrich a company',
        category: ToolCategory.LOGIC_FUNCTION,
        executionRef: {
          kind: 'logic_function',
          logicFunctionId: 'logic-function-id',
        },
      },
      args: {},
      context: { workspaceId: WORKSPACE_ID, authContext },
    });

    expect(output.success).toBe(true);
    expect(execute).toHaveBeenCalledWith(
      expect.objectContaining({ authContext }),
    );
  });
});
