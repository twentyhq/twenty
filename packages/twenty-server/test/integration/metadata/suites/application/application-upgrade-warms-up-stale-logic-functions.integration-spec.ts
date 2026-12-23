import { Queue } from 'bullmq';
import IORedis from 'ioredis';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { buildDefaultObjectManifest } from 'test/integration/metadata/suites/application/utils/build-default-object-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { createAppTarball } from 'test/integration/metadata/suites/application/utils/create-app-tarball.util';
import { installApplication } from 'test/integration/metadata/suites/application/utils/install-application.util';
import { uploadAppTarball } from 'test/integration/metadata/suites/application/utils/upload-app-tarball.util';
import { buildUniqueMetadataName } from 'test/integration/sdk-client/utils/build-unique-metadata-name.util';
import {
  type LogicFunctionManifest,
  type ObjectManifest,
} from 'twenty-shared/application';
import { v4 as uuidv4 } from 'uuid';

import {
  WARM_UP_LOGIC_FUNCTION_JOB_NAME,
  type WarmUpLogicFunctionJobData,
} from 'src/engine/core-modules/logic-function/logic-function-warm-up/jobs/warm-up-logic-function.job-constants';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';

jest.setTimeout(120000);

const BUNDLE = 'export const main = () => ({});';

describe('Application upgrade warms up the logic functions it leaves stale', () => {
  const usesCoreFunctionId = uuidv4();
  const builtBeforeFlagFunctionId = uuidv4();
  const metadataOnlyFunctionId = uuidv4();
  const applicationUniversalIdentifier = uuidv4();
  const roleId = uuidv4();

  let redisConnection: IORedis;
  let lambdaManagementQueue: Queue;

  const buildLogicFunctionManifest = ({
    universalIdentifier,
    usesSdkClientCore,
  }: Pick<
    LogicFunctionManifest,
    'universalIdentifier' | 'usesSdkClientCore'
  >): LogicFunctionManifest => ({
    universalIdentifier,
    name: universalIdentifier,
    handlerName: 'main',
    sourceHandlerPath: `src/${universalIdentifier}.ts`,
    builtHandlerPath: `src/${universalIdentifier}.mjs`,
    builtHandlerChecksum: 'unchanged-bundle',
    usesSdkClientCore,
  });

  const installVersion = async ({
    version,
    objects,
  }: {
    version: string;
    objects: ObjectManifest[];
  }): Promise<string[]> => {
    const logicFunctions = [
      buildLogicFunctionManifest({
        universalIdentifier: usesCoreFunctionId,
        usesSdkClientCore: true,
      }),
      buildLogicFunctionManifest({
        universalIdentifier: builtBeforeFlagFunctionId,
      }),
      buildLogicFunctionManifest({
        universalIdentifier: metadataOnlyFunctionId,
        usesSdkClientCore: false,
      }),
    ];

    const tarballBuffer = await createAppTarball({
      'manifest.json': JSON.stringify(
        buildBaseManifest({
          appId: applicationUniversalIdentifier,
          roleId,
          overrides: { logicFunctions, objects },
        }),
      ),
      'package.json': JSON.stringify({
        name: `test-upgrade-warm-up-${applicationUniversalIdentifier}`,
        version,
      }),
      ...Object.fromEntries(
        logicFunctions.flatMap(({ sourceHandlerPath, builtHandlerPath }) => [
          [sourceHandlerPath, BUNDLE],
          [builtHandlerPath, BUNDLE],
        ]),
      ),
    });

    const { errors: uploadErrors } = await uploadAppTarball({
      tarballBuffer,
      universalIdentifier: applicationUniversalIdentifier,
    });

    expect(uploadErrors).toBeUndefined();

    await lambdaManagementQueue.drain();

    const { errors } = await installApplication({
      input: { universalIdentifier: applicationUniversalIdentifier },
      expectToFail: false,
    });

    expect(errors).toBeUndefined();

    const jobs = await lambdaManagementQueue.getJobs([
      'waiting',
      'paused',
      'prioritized',
    ]);

    return jobs
      .filter(({ name }) => name === WARM_UP_LOGIC_FUNCTION_JOB_NAME)
      .map(
        ({ data }: { data: WarmUpLogicFunctionJobData }) =>
          data.logicFunctionUniversalIdentifier,
      )
      .sort();
  };

  beforeAll(async () => {
    jest.useRealTimers();
    redisConnection = new IORedis(
      process.env.REDIS_QUEUE_URL ??
        process.env.REDIS_URL ??
        'redis://localhost:6379',
      { maxRetriesPerRequest: null },
    );
    lambdaManagementQueue = new Queue(MessageQueue.lambdaManagementQueue, {
      connection: redisConnection,
    });
    await lambdaManagementQueue.pause();
  });

  afterEach(async () => {
    await lambdaManagementQueue.drain();
    await lambdaManagementQueue.resume();
  });

  afterAll(async () => {
    await lambdaManagementQueue.close();
    await redisConnection.quit();
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier,
    });
    jest.useFakeTimers();
  });

  it('warms up the functions whose SDK client changed, and only one when it did not', async () => {
    const nameSingular = buildUniqueMetadataName('warmUpProbe');
    const object = buildDefaultObjectManifest({
      applicationUniversalIdentifier,
      nameSingular,
      namePlural: `${nameSingular}s`,
      labelSingular: nameSingular,
      labelPlural: `${nameSingular}s`,
      description: 'Object that changes the generated SDK client',
    });

    expect(await installVersion({ version: '1.0.0', objects: [] })).toEqual(
      [
        usesCoreFunctionId,
        builtBeforeFlagFunctionId,
        metadataOnlyFunctionId,
      ].sort(),
    );

    expect(
      await installVersion({ version: '1.1.0', objects: [object] }),
    ).toEqual([usesCoreFunctionId, builtBeforeFlagFunctionId].sort());

    const warmedUpWithSameClient = await installVersion({
      version: '1.2.0',
      objects: [object],
    });

    expect(warmedUpWithSameClient).toHaveLength(1);
    expect(warmedUpWithSameClient).not.toContain(metadataOnlyFunctionId);
  });
});
