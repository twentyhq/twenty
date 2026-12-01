import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import {
  type LogicFunctionManifest,
  type Manifest,
} from 'twenty-shared/application';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';

import {
  LogicFunctionEntity,
  LogicFunctionExecutionMode,
} from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const TEST_APP_ID = 'd4a1b2c3-0011-4000-a000-000000000011';
const TEST_ROLE_ID = 'd4a1b2c3-0012-4000-a000-000000000012';
const LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER =
  'd4a1b2c3-0013-4000-a000-000000000013';
const BUILT_HANDLER_CHECKSUM = 'checksum-prebuilt-function';

const logicFunctionManifest: LogicFunctionManifest = {
  universalIdentifier: LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'prebuilt-function',
  handlerName: 'main',
  sourceHandlerPath: 'src/prebuilt-function.ts',
  builtHandlerPath: 'dist/prebuilt-function.mjs',
  builtHandlerChecksum: BUILT_HANDLER_CHECKSUM,
};

type TestContext = {
  builtHandlerChecksum: string | undefined;
};

const testCases: EachTestingContext<TestContext>[] = [
  {
    title: 'no checksum',
    context: { builtHandlerChecksum: undefined },
  },
  {
    title: 'an empty checksum',
    context: { builtHandlerChecksum: '' },
  },
];

const buildManifest = (builtHandlerChecksum: string | undefined): Manifest =>
  buildBaseManifest({
    appId: TEST_APP_ID,
    roleId: TEST_ROLE_ID,
    overrides: {
      logicFunctions: [
        {
          ...logicFunctionManifest,
          // Crafted manifests skip the SDK's types.
          builtHandlerChecksum: builtHandlerChecksum as string,
        },
      ],
    },
  });

const findStoredLogicFunction = () =>
  getCoreRepository<LogicFunctionEntity>(LogicFunctionEntity).findOneByOrFail({
    universalIdentifier: LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
    workspaceId: SEED_APPLE_WORKSPACE_ID,
  });

describe('Sync application should fail on a PREBUILT logic function without a checksum', () => {
  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'Prebuilt Logic Function Checksum App',
      description: 'App for testing the checksum of a PREBUILT logic function',
      sourcePath: 'test-prebuilt-logic-function-checksum',
    });

    await syncApplication({
      manifest: buildManifest(BUILT_HANDLER_CHECKSUM),
      expectToFail: false,
    });

    const { id } = await findStoredLogicFunction();

    await getCoreRepository<LogicFunctionEntity>(LogicFunctionEntity).update(
      { id },
      { executionMode: LogicFunctionExecutionMode.PREBUILT },
    );
    await getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, [
      'flatLogicFunctionMaps',
    ]);
  }, 60000);

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
    });
  });

  it.each(eachTestingContextFilter(testCases))(
    'should refuse a manifest with $title',
    async ({ context }) => {
      const { errors } = await syncApplication({
        manifest: buildManifest(context.builtHandlerChecksum),
        expectToFail: true,
      });

      expectOneNotInternalServerErrorSnapshot({ errors });
      expect(await findStoredLogicFunction()).toMatchObject({
        executionMode: LogicFunctionExecutionMode.PREBUILT,
        checksum: BUILT_HANDLER_CHECKSUM,
      });
    },
    60000,
  );
});
