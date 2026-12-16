import { createFileUploadMutation } from 'test/integration/graphql/utils/upload-file-with-direct-upload.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';

import { createClient } from 'redis';
import { FileFolder } from 'twenty-shared/types';
import { type Repository } from 'typeorm';
import { v4 } from 'uuid';

import { type FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { UsageLimitEntity } from 'src/engine/core-modules/usage-limit/usage-limit.entity';
import { UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';
import { UsageResourceType } from 'src/engine/core-modules/usage/enums/usage-resource-type.enum';
import { UsageUnit } from 'src/engine/core-modules/usage/enums/usage-unit.enum';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

describe('Storage stock limit', () => {
  let usageLimitRepository: Repository<UsageLimitEntity>;
  let redis: Awaited<ReturnType<typeof createClient>>;
  let fileStorageService: FileStorageService;
  let applicationUniversalIdentifier: string;
  const writtenFiles = new Map<string, FileFolder>();

  const refreshUsageLimitsCache = () =>
    getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, ['usageLimits']);

  const dropStockCounters = async () => {
    const keys = await redis.keys(
      `*{${SEED_APPLE_WORKSPACE_ID}}:stock-held:STORAGE:*`,
    );

    if (keys.length > 0) {
      await redis.del(keys);
    }
  };

  const deleteStorageStockLimits = async () => {
    await usageLimitRepository.delete({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      resourceType: UsageResourceType.STORAGE,
    });
    await refreshUsageLimitsCache();
  };

  const saveWorkspaceStorageLimit = async ({
    unit,
    limitValue,
  }: {
    unit: UsageUnit;
    limitValue: number;
  }) => {
    await usageLimitRepository.save({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      resourceType: UsageResourceType.STORAGE,
      operationType: UsageOperationType.STORAGE_FILE,
      spenderType: 'workspace',
      spenderId: '',
      limitKind: 'stock',
      periodCount: 1,
      periodUnit: 'lifetime',
      unit,
      limitValue,
      burstValue: null,
    });
    await refreshUsageLimitsCache();
  };

  const writeFile = ({
    resourcePath,
    content,
    fileFolder = FileFolder.Workflow,
    shouldAssertStorageStock,
  }: {
    resourcePath: string;
    content: string;
    fileFolder?: FileFolder;
    shouldAssertStorageStock?: boolean;
  }) => {
    writtenFiles.set(resourcePath, fileFolder);

    return fileStorageService.writeFile({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationUniversalIdentifier,
      fileFolder,
      resourcePath,
      sourceFile: content,
      settings: { isTemporaryFile: false, toDelete: false },
      shouldAssertStorageStock,
    });
  };

  const deleteFile = ({
    resourcePath,
    fileFolder,
  }: {
    resourcePath: string;
    fileFolder: FileFolder;
  }) =>
    fileStorageService.deleteFile({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationUniversalIdentifier,
      fileFolder,
      resourcePath,
    });

  const createFileUpload = (size: number) =>
    makeMetadataApiRequest({
      query: createFileUploadMutation,
      variables: { filename: 'stock-limit.txt', size, fileFolder: 'Workflow' },
    });

  const expectRefused = (response: { body: { errors?: unknown[] } }) => {
    expect(
      (response.body.errors?.[0] as { extensions?: { subCode?: string } })
        ?.extensions?.subCode,
    ).toBe('STOCK_EXHAUSTED');
  };

  beforeAll(async () => {
    usageLimitRepository =
      getCoreRepository<UsageLimitEntity>(UsageLimitEntity);
    redis = await createClient({ url: process.env.REDIS_URL }).connect();
    fileStorageService =
      getAppProviderByClassName<FileStorageService>('FileStorageService');

    const [workspaceCustomApplication]: { universalIdentifier: string }[] =
      await global.testDataSource.query(
        `SELECT application."universalIdentifier"
         FROM core."workspace" workspace
         JOIN core."application" application
           ON application.id = workspace."workspaceCustomApplicationId"
         WHERE workspace.id = $1`,
        [SEED_APPLE_WORKSPACE_ID],
      );

    applicationUniversalIdentifier =
      workspaceCustomApplication.universalIdentifier;

    await deleteStorageStockLimits();
  });

  beforeEach(async () => {
    await dropStockCounters();
  });

  afterEach(async () => {
    await deleteStorageStockLimits();

    for (const [resourcePath, fileFolder] of writtenFiles) {
      await deleteFile({ resourcePath, fileFolder });
    }

    writtenFiles.clear();

    await dropStockCounters();
  });

  afterAll(async () => {
    await redis.quit();
  });

  it('admits an overwrite that grows a file while over the file cap', async () => {
    const resourcePath = `stock-limit/${v4()}.txt`;

    await writeFile({ resourcePath, content: 'a' });
    await writeFile({
      resourcePath: `stock-limit/${v4()}.txt`,
      content: 'a',
    });
    await saveWorkspaceStorageLimit({ unit: UsageUnit.FILE, limitValue: 1 });

    expectRefused(await createFileUpload(1));

    await expect(
      writeFile({ resourcePath, content: 'a longer content' }),
    ).resolves.toBeDefined();
  });

  it('stores a generated SDK client while the workspace is over its byte cap', async () => {
    await writeFile({
      resourcePath: `stock-limit/${v4()}.txt`,
      content: 'already over the cap',
    });
    await saveWorkspaceStorageLimit({ unit: UsageUnit.BYTE, limitValue: 1 });

    await expect(
      writeFile({ resourcePath: `stock-limit/${v4()}.txt`, content: 'a' }),
    ).rejects.toThrow('STORAGE limit reached for this workspace');

    await expect(
      writeFile({
        resourcePath: `stock-limit/${v4()}.txt`,
        content: 'generated client',
        fileFolder: FileFolder.GeneratedSdkClient,
        shouldAssertStorageStock: false,
      }),
    ).resolves.toBeDefined();
  });
});
