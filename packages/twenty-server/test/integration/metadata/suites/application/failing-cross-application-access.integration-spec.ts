import crypto from 'crypto';
import { findApplicationRegistrationVariables } from 'test/integration/metadata/suites/application-registration-variable/utils/application-registration-variable-api.util';
import { findApplicationRegistrationByUniversalIdentifier } from 'test/integration/metadata/suites/application-registration/utils/find-application-registration-by-universal-identifier.util';
import { findApplicationRegistrationStats } from 'test/integration/metadata/suites/application-registration/utils/find-application-registration-stats.util';
import { findApplicationRegistrationTarballUrl } from 'test/integration/metadata/suites/application-registration/utils/find-application-registration-tarball-url.util';
import { findManyApplicationRegistrations } from 'test/integration/metadata/suites/application-registration/utils/find-many-application-registrations.util';
import { findOneApplicationRegistration } from 'test/integration/metadata/suites/application-registration/utils/find-one-application-registration.util';
import { deleteOneAgent } from 'test/integration/metadata/suites/agent/utils/delete-one-agent.util';
import { findAgents } from 'test/integration/metadata/suites/agent/utils/find-agents.util';
import { findOneAgent } from 'test/integration/metadata/suites/agent/utils/find-one-agent.util';
import { updateOneAgent } from 'test/integration/metadata/suites/agent/utils/update-one-agent.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { completeApplicationFileUploads } from 'test/integration/metadata/suites/application/utils/complete-application-file-uploads.util';
import { createApplicationFileUploads } from 'test/integration/metadata/suites/application/utils/create-application-file-uploads.util';
import { exportApplication } from 'test/integration/metadata/suites/application/utils/export-application.util';
import { findApplicationFiles } from 'test/integration/metadata/suites/application/utils/find-application-files.util';
import { installApplication } from 'test/integration/metadata/suites/application/utils/install-application.util';
import { installMarketplaceApp } from 'test/integration/metadata/suites/application/utils/install-marketplace-app.util';
import { runApplicationHealthCheck } from 'test/integration/metadata/suites/application/utils/run-application-health-check.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { triggerInstallApplication } from 'test/integration/metadata/suites/application/utils/trigger-install-application.util';
import { triggerUninstallApplication } from 'test/integration/metadata/suites/application/utils/trigger-uninstall-application.util';
import { triggerUpgradeApplication } from 'test/integration/metadata/suites/application/utils/trigger-upgrade-application.util';
import { uninstallApplication } from 'test/integration/metadata/suites/application/utils/uninstall-application.util';
import { updateApplication } from 'test/integration/metadata/suites/application/utils/update-application.util';
import { uploadApplicationFile } from 'test/integration/metadata/suites/application/utils/upload-application-file.util';
import {
  type ApplicationWithResources,
  DEFAULT_PERMISSION_FLAG_UNIVERSAL_IDENTIFIERS,
  setupApplicationWithResources,
} from 'test/integration/metadata/suites/application/utils/setup-application-with-resources.util';
import { findApplicationConnectedAccounts } from 'test/integration/metadata/suites/connected-account/utils/find-application-connected-accounts.util';
import { findApplicationConnectionProviders } from 'test/integration/metadata/suites/connection-provider/utils/find-application-connection-providers.util';
import { findFrontComponents } from 'test/integration/metadata/suites/front-component/utils/find-front-components.util';
import { executeLogicFunction } from 'test/integration/metadata/suites/logic-function/utils/execute-logic-function.util';
import { findManyLogicFunctions } from 'test/integration/metadata/suites/logic-function/utils/find-many-logic-functions.util';
import { findOneLogicFunction } from 'test/integration/metadata/suites/logic-function/utils/find-one-logic-function.util';
import { getLogicFunctionSourceCode } from 'test/integration/metadata/suites/logic-function/utils/get-logic-function-source-code.util';
import { updateLogicFunctionSource } from 'test/integration/metadata/suites/logic-function/utils/update-logic-function-source.util';
import { activateSkill } from 'test/integration/metadata/suites/skill/utils/activate-skill.util';
import { deactivateSkill } from 'test/integration/metadata/suites/skill/utils/deactivate-skill.util';
import { deleteSkill } from 'test/integration/metadata/suites/skill/utils/delete-skill.util';
import { findSkill } from 'test/integration/metadata/suites/skill/utils/find-skill.util';
import { findSkills } from 'test/integration/metadata/suites/skill/utils/find-skills.util';
import { updateSkill } from 'test/integration/metadata/suites/skill/utils/update-skill.util';
import { deleteTrigger } from 'test/integration/metadata/suites/trigger/utils/delete-trigger.util';
import { findTriggers } from 'test/integration/metadata/suites/trigger/utils/find-triggers.util';
import { updateTrigger } from 'test/integration/metadata/suites/trigger/utils/update-trigger.util';
import {
  createMcpServer,
  deleteMcpServer,
  syncMcpServerTools,
  updateMcpServer,
} from 'test/integration/metadata/suites/utils/mcp-server-test.util';
import {
  type FakeMcpServer,
  startFakeMcpServer,
} from 'test/integration/metadata/suites/utils/mcp-server-fake-server.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { updateConfigVariable } from 'test/integration/twenty-config/utils/update-config-variable.util';
import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { generateAppleAdminApplicationTokenPair } from 'test/integration/utils/generate-apple-admin-application-token-pair.util';
import { generateApplicationTokenPair } from 'test/integration/utils/generate-application-token-pair.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';

import { type BaseGraphQLError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { type LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import { LogicFunctionExecutionStatus } from 'src/engine/metadata-modules/logic-function/dtos/logic-function-execution-result.dto';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

type GlobalTestContext = {
  callingApplication: ApplicationWithResources;
  otherApplication: ApplicationWithResources;
  userBoundToken: string;
  unboundToken: string;
  workspaceCustomMcpServerId: string;
};

type TokenTestContext = {
  token: (globalContext: GlobalTestContext) => string;
};

type EndpointTestContext = {
  requestOtherApplication: (params: {
    otherApplication: ApplicationWithResources;
    token: string;
  }) => Promise<{ errors: BaseGraphQLError[] }>;
};

type McpServerEndpointTestContext = {
  requestMcpServer: (params: {
    mcpServerId: string;
    token: string;
  }) => Promise<{ errors: BaseGraphQLError[] }>;
};

type ListEndpointTestContext = {
  listApplicationIds: (token: string) => Promise<(string | undefined)[]>;
  expectedApplicationIds: (globalContext: GlobalTestContext) => string[];
};

const tokenTestCases: EachTestingContext<TokenTestContext>[] = [
  {
    title: 'with a user-bound application token',
    context: { token: (globalContext) => globalContext.userBoundToken },
  },
  {
    title: 'with an application token without user binding',
    context: { token: (globalContext) => globalContext.unboundToken },
  },
];

const singleTargetEndpointTestCases: EachTestingContext<EndpointTestContext>[] =
  [
    {
      title: 'findApplicationRegistrationByUniversalIdentifier',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          findApplicationRegistrationByUniversalIdentifier({
            input: {
              universalIdentifier: otherApplication.universalIdentifier,
            },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'findOneApplicationRegistration',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          findOneApplicationRegistration({
            input: { id: otherApplication.applicationRegistrationId },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'findApplicationRegistrationStats',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          findApplicationRegistrationStats({
            input: { id: otherApplication.applicationRegistrationId },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'findApplicationRegistrationVariables',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          findApplicationRegistrationVariables({
            applicationRegistrationId:
              otherApplication.applicationRegistrationId,
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'applicationRegistrationTarballUrl',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          findApplicationRegistrationTarballUrl({
            input: { id: otherApplication.applicationRegistrationId },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'exportApplication',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          exportApplication({
            universalIdentifier: otherApplication.universalIdentifier,
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'findOneLogicFunction',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          findOneLogicFunction({
            input: { id: otherApplication.logicFunctionId },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'getLogicFunctionSourceCode',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          getLogicFunctionSourceCode({
            input: { id: otherApplication.logicFunctionId },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'updateOneLogicFunction',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          updateLogicFunctionSource({
            input: {
              id: otherApplication.logicFunctionId,
              update: {
                sourceHandlerCode: 'export const handler = () => "pwned";',
              },
            },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'runApplicationHealthCheck',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          runApplicationHealthCheck({
            input: { applicationId: otherApplication.id },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'applicationConnectionProviders',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          findApplicationConnectionProviders({
            input: { applicationId: otherApplication.id },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'applicationConnectedAccounts',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          findApplicationConnectedAccounts({
            input: { applicationId: otherApplication.id },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'findOneAgent',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          findOneAgent({
            input: { id: otherApplication.agentId },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'updateOneAgent',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          updateOneAgent({
            input: {
              id: otherApplication.agentId,
              prompt: 'Taken over by another application',
            },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'deleteOneAgent',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          deleteOneAgent({
            input: { id: otherApplication.agentId },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'triggers',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          findTriggers({
            input: { agentId: otherApplication.agentId },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'updateTrigger',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          updateTrigger({
            input: {
              id: otherApplication.agentTriggerId,
              update: { isActive: true },
            },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'deleteTrigger',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          deleteTrigger({
            input: { id: otherApplication.agentTriggerId },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'skill',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          findSkill({
            input: { id: otherApplication.skillId },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'updateSkill',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          updateSkill({
            input: { id: otherApplication.skillId, label: 'Renamed skill' },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'deleteSkill',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          deleteSkill({
            input: { id: otherApplication.skillId },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'activateSkill',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          activateSkill({
            input: { id: otherApplication.skillId },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'deactivateSkill',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          deactivateSkill({
            input: { id: otherApplication.skillId },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'syncApplication',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          syncApplication({
            manifest: buildBaseManifest({
              appId: otherApplication.universalIdentifier,
              roleId: crypto.randomUUID(),
            }),
            dryRun: true,
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'uploadApplicationFile',
      context: {
        requestOtherApplication: async ({ otherApplication, token }) => {
          jest.useRealTimers();

          try {
            return await uploadApplicationFile({
              applicationUniversalIdentifier:
                otherApplication.universalIdentifier,
              fileFolder: 'BuiltLogicFunction',
              filePath: 'dist/handler.mjs',
              fileBuffer: Buffer.from('export const handler = () => {};'),
              filename: 'handler.mjs',
              contentType: 'application/javascript',
              token,
              expectToFail: true,
            });
          } finally {
            jest.useFakeTimers();
          }
        },
      },
    },
    {
      title: 'createApplicationFileUploads',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          createApplicationFileUploads({
            applicationUniversalIdentifier:
              otherApplication.universalIdentifier,
            files: [
              {
                fileFolder: 'BuiltLogicFunction',
                filePath: 'dist/handler.mjs',
                size: 32,
              },
            ],
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'findApplicationFiles',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          findApplicationFiles({
            applicationUniversalIdentifier:
              otherApplication.universalIdentifier,
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'completeApplicationFileUploads',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          completeApplicationFileUploads({
            applicationUniversalIdentifier:
              otherApplication.universalIdentifier,
            fileIds: [crypto.randomUUID()],
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'installApplication',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          installApplication({
            input: {
              universalIdentifier: otherApplication.universalIdentifier,
            },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'installMarketplaceApp',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          installMarketplaceApp({
            input: {
              universalIdentifier: otherApplication.universalIdentifier,
            },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'triggerInstallApplication',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          triggerInstallApplication({
            input: {
              universalIdentifier: otherApplication.universalIdentifier,
            },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'uninstallApplication',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          uninstallApplication({
            universalIdentifier: otherApplication.universalIdentifier,
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'triggerUninstallApplication',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          triggerUninstallApplication({
            input: {
              universalIdentifier: otherApplication.universalIdentifier,
            },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'triggerUpgradeApplication',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          triggerUpgradeApplication({
            input: {
              universalIdentifier: otherApplication.universalIdentifier,
              targetVersion: '1.0.0',
            },
            token,
            expectToFail: true,
          }),
      },
    },
    {
      title: 'updateApplication',
      context: {
        requestOtherApplication: ({ otherApplication, token }) =>
          updateApplication({
            input: { id: otherApplication.id, autoUpgrade: false },
            token,
            expectToFail: true,
          }),
      },
    },
  ];

const listEndpointTestCases: EachTestingContext<ListEndpointTestContext>[] = [
  {
    title: 'findManyApplicationRegistrations',
    context: {
      listApplicationIds: async (token) => {
        const { data } = await findManyApplicationRegistrations({
          token,
          expectToFail: false,
        });

        return data.findManyApplicationRegistrations.map(({ id }) => id);
      },
      expectedApplicationIds: ({ callingApplication }) => [
        callingApplication.applicationRegistrationId,
      ],
    },
  },
  {
    title: 'findManyLogicFunctions',
    context: {
      listApplicationIds: async (token) => {
        const { data } = await findManyLogicFunctions({
          token,
          expectToFail: false,
        });

        return data.findManyLogicFunctions.map(
          ({ applicationId }) => applicationId,
        );
      },
      expectedApplicationIds: ({ callingApplication }) => [
        callingApplication.id,
        callingApplication.id,
        callingApplication.id,
      ],
    },
  },
  {
    title: 'frontComponents',
    context: {
      listApplicationIds: async (token) => {
        const { data } = await findFrontComponents({
          token,
          expectToFail: false,
        });

        return data.frontComponents.map(({ applicationId }) => applicationId);
      },
      expectedApplicationIds: ({ callingApplication }) => [
        callingApplication.id,
      ],
    },
  },
  {
    title: 'findManyAgents',
    context: {
      listApplicationIds: async (token) => {
        const { data } = await findAgents({
          input: undefined,
          token,
          expectToFail: false,
        });

        return data.findManyAgents.map(({ applicationId }) => applicationId);
      },
      expectedApplicationIds: ({ callingApplication }) => [
        callingApplication.id,
      ],
    },
  },
  {
    title: 'skills',
    context: {
      listApplicationIds: async (token) => {
        const { data } = await findSkills({
          input: undefined,
          token,
          expectToFail: false,
        });

        return data.skills.map(({ applicationId }) => applicationId);
      },
      expectedApplicationIds: ({ callingApplication }) => [
        callingApplication.id,
      ],
    },
  },
];

const workspaceCustomMcpServerEndpointTestCases: EachTestingContext<McpServerEndpointTestContext>[] =
  [
    {
      title: 'updateMcpServer',
      context: {
        requestMcpServer: async ({ mcpServerId, token }) =>
          (
            await updateMcpServer({
              id: mcpServerId,
              update: { label: 'Renamed MCP server' },
              token,
            })
          ).body,
      },
    },
    {
      title: 'syncMcpServerTools',
      context: {
        requestMcpServer: async ({ mcpServerId, token }) =>
          (await syncMcpServerTools({ id: mcpServerId, token: token })).body,
      },
    },
    {
      title: 'deleteMcpServer',
      context: {
        requestMcpServer: async ({ mcpServerId, token }) =>
          (await deleteMcpServer({ id: mcpServerId, token: token })).body,
      },
    },
  ];

describe('Application token access to another application should fail', () => {
  let globalTestContext: GlobalTestContext;
  let executeSpy: jest.SpyInstance;
  let fakeMcpServer: FakeMcpServer;

  beforeAll(async () => {
    const callingApplication = await setupApplicationWithResources({
      name: 'Calling Application',
      permissionFlagUniversalIdentifiers: [
        ...DEFAULT_PERMISSION_FLAG_UNIVERSAL_IDENTIFIERS,
        SystemPermissionFlag.AI_SETTINGS,
      ],
    });
    const otherApplication = await setupApplicationWithResources({
      name: 'Other Application',
    });

    const [userBoundTokenPair, unboundTokenPair] = await Promise.all([
      generateAppleAdminApplicationTokenPair({
        applicationId: callingApplication.id,
      }),
      generateApplicationTokenPair({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        applicationId: callingApplication.id,
      }),
    ]);

    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_MCP_SERVERS_ENABLED,
      value: true,
      expectToFail: false,
    });

    await updateConfigVariable({
      input: {
        key: 'OUTBOUND_HTTP_ALLOWED_INTERNAL_HOSTS',
        value: ['127.0.0.1'],
      },
    });
    fakeMcpServer = await startFakeMcpServer();

    const createMcpServerResponse = await createMcpServer({
      name: 'cross_application_docs',
      label: 'Cross application docs',
      url: fakeMcpServer.url,
    });

    globalTestContext = {
      callingApplication,
      otherApplication,
      userBoundToken: userBoundTokenPair.applicationAccessToken.token,
      unboundToken: unboundTokenPair.applicationAccessToken.token,
      workspaceCustomMcpServerId:
        createMcpServerResponse.body.data.createMcpServer.id,
    };
  }, 120000);

  beforeEach(() => {
    executeSpy = jest
      .spyOn(
        getAppProviderByClassName<LogicFunctionExecutorService>(
          'LogicFunctionExecutorService',
        ),
        'execute',
      )
      .mockResolvedValue({
        data: { ran: true },
        duration: 1,
        billedDurationMs: 1,
        logs: '',
        status: LogicFunctionExecutionStatus.SUCCESS,
      });
  });

  afterEach(() => {
    executeSpy.mockRestore();
  });

  afterAll(async () => {
    await deleteMcpServer({ id: globalTestContext.workspaceCustomMcpServerId });
    await fakeMcpServer.close();
    await updateConfigVariable({
      input: { key: 'OUTBOUND_HTTP_ALLOWED_INTERNAL_HOSTS', value: [] },
    });
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier:
        globalTestContext.callingApplication.universalIdentifier,
    });
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier:
        globalTestContext.otherApplication.universalIdentifier,
    });
  });

  describe.each(eachTestingContextFilter(tokenTestCases))(
    '$title',
    ({ context: tokenContext }) => {
      it.each(eachTestingContextFilter(singleTargetEndpointTestCases))(
        'should refuse $title on another application',
        async ({ context }) => {
          const { errors } = await context.requestOtherApplication({
            otherApplication: globalTestContext.otherApplication,
            token: tokenContext.token(globalTestContext),
          });

          expectOneNotInternalServerErrorSnapshot({ errors });
        },
      );

      it.each(
        eachTestingContextFilter(workspaceCustomMcpServerEndpointTestCases),
      )(
        'should refuse $title on an MCP server of the workspace custom application',
        async ({ context }) => {
          const { errors } = await context.requestMcpServer({
            mcpServerId: globalTestContext.workspaceCustomMcpServerId,
            token: tokenContext.token(globalTestContext),
          });

          expectOneNotInternalServerErrorSnapshot({ errors });
        },
      );

      it('should refuse to run a workflow action of another application', async () => {
        const { errors } = await executeLogicFunction({
          input: {
            id: globalTestContext.otherApplication
              .workflowActionLogicFunctionId,
            payload: {},
          },
          token: tokenContext.token(globalTestContext),
          expectToFail: true,
        });

        expectOneNotInternalServerErrorSnapshot({ errors });
        expect(executeSpy).not.toHaveBeenCalled();
      });

      it.each(eachTestingContextFilter(listEndpointTestCases))(
        'should only list its own application items from $title',
        async ({ context }) => {
          const applicationIds = await context.listApplicationIds(
            tokenContext.token(globalTestContext),
          );

          expect(applicationIds).toEqual(
            context.expectedApplicationIds(globalTestContext),
          );
        },
      );
    },
  );
});
