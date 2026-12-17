import { setManualRecordShare } from 'test/integration/utils/set-manual-record-share.util';
/* @license Enterprise */

import { type WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { type WorkspaceTransactionScope } from 'src/engine/twenty-orm/types/workspace-transaction-scope.type';
import { randomUUID } from 'node:crypto';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import {
  RecordShareAccessLevel,
  RecordSharePrincipalType,
  RecordShareRowCause,
} from 'twenty-shared/types';

import { ObjectMetadataEntity } from 'src/engine/metadata-modules/object-metadata/object-metadata.entity';
import { type RecordPermissionReadRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/record-permission-read.repository';
import { type RecordShareStorageService } from 'src/engine/permissions/internal/record-share/services/record-share-storage.service';
import { type RecordShareInput } from 'src/engine/permissions/internal/record-share/types/record-share-input.type';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { PERSON_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/person-data-seeds.constant';

describe('recordShare object', () => {
  let recordShareStorageService: RecordShareStorageService;
  let recordPermissionReadRepository: RecordPermissionReadRepository;
  let personObjectMetadataId: string;
  let recordShareInput: RecordShareInput;

  const sourceId = randomUUID();

  beforeAll(async () => {
    recordShareStorageService =
      getAppProviderByClassName<RecordShareStorageService>(
        'RecordShareStorageService',
      );
    recordPermissionReadRepository =
      getAppProviderByClassName<RecordPermissionReadRepository>(
        'RecordPermissionReadRepository',
      );

    const personObjectMetadata = await getCoreRepository<ObjectMetadataEntity>(
      ObjectMetadataEntity,
    ).findOneOrFail({
      where: {
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        nameSingular: 'person',
      },
    });

    personObjectMetadataId = personObjectMetadata.id;

    recordShareInput = {
      recordId: PERSON_DATA_SEED_IDS.ID_1,
      objectMetadataId: personObjectMetadataId,
      principalId: randomUUID(),
      principalType: RecordSharePrincipalType.WORKSPACE_MEMBER,
      accessLevel: RecordShareAccessLevel.READ,
      rowCause: RecordShareRowCause.MANUAL,
      sourceId,
    };
  });

  afterAll(async () => {
    await recordShareStorageService.deleteMatching({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      criteria: { sourceId },
    });
  });

  it('serializes concurrent replacements and preserves other grant sources', async () => {
    const recordId = randomUUID();
    const share = { ...recordShareInput, recordId, sourceId: recordId };
    const workspaceId = SEED_APPLE_WORKSPACE_ID;
    await recordShareStorageService.insertMany({
      workspaceId,
      recordShares: [
        { ...share, rowCause: RecordShareRowCause.OWNER },
        { ...share, rowCause: RecordShareRowCause.APPLICATION },
      ],
    });
    const readShares = () =>
      recordPermissionReadRepository.findRecordShares({
        workspaceId,
        objectMetadataId: personObjectMetadataId,
        recordIds: [recordId],
      });
    try {
      await Promise.all(
        Array.from({ length: 8 }, () =>
          setManualRecordShare({
            workspaceId,
            share,
            enabled: true,
          }),
        ),
      );
      expect(await readShares()).toHaveLength(3);
      const manager = getAppProviderByClassName<WorkspaceOrmManager>(
        'WorkspaceOrmManager',
      );
      const runTransaction = manager.runInWorkspaceTransaction.bind(manager);
      const transactionSpy = jest
        .spyOn(manager, 'runInWorkspaceTransaction')
        .mockImplementationOnce(
          <TResult>(
            work: (scope: WorkspaceTransactionScope) => Promise<TResult>,
          ): Promise<TResult> =>
            runTransaction(async (scope: WorkspaceTransactionScope) => {
              await work(scope);
              throw new Error('Abort grant transaction');
            }),
        );
      try {
        await expect(
          setManualRecordShare({
            workspaceId,
            share,
            enabled: false,
          }),
        ).rejects.toThrow('Abort grant transaction');
      } finally {
        transactionSpy.mockRestore();
      }
      expect(await readShares()).toHaveLength(3);
      await setManualRecordShare({
        workspaceId,
        share: { ...share, sourceId: randomUUID() },
        enabled: false,
      });
      expect(await readShares()).toHaveLength(2);
      await setManualRecordShare({
        workspaceId,
        share,
        enabled: false,
      });
      expect(
        (await readShares()).map(({ rowCause }) => rowCause).sort(),
      ).toEqual(
        [RecordShareRowCause.OWNER, RecordShareRowCause.APPLICATION].sort(),
      );
    } finally {
      await recordShareStorageService.deleteByRecordIds({
        workspaceId,
        objectMetadataId: personObjectMetadataId,
        recordIds: [recordId],
      });
    }
  });

  it('inserts, reads back, deduplicates and removes shares through the service', async () => {
    await recordShareStorageService.insertMany({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      recordShares: [recordShareInput],
    });

    const insertedRecordShares =
      await recordPermissionReadRepository.findRecordShares({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        objectMetadataId: personObjectMetadataId,
        recordIds: [PERSON_DATA_SEED_IDS.ID_1],
      });

    expect(insertedRecordShares).toHaveLength(1);
    expect(insertedRecordShares[0]).toMatchObject(recordShareInput);

    await recordShareStorageService.insertMany({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      recordShares: [
        { ...recordShareInput, accessLevel: RecordShareAccessLevel.FULL },
      ],
    });

    const recordSharesAfterDuplicateInsert =
      await recordPermissionReadRepository.findRecordShares({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        objectMetadataId: personObjectMetadataId,
        recordIds: [PERSON_DATA_SEED_IDS.ID_1],
      });

    expect(recordSharesAfterDuplicateInsert).toHaveLength(1);
    expect(recordSharesAfterDuplicateInsert[0].accessLevel).toBe(
      RecordShareAccessLevel.READ,
    );

    await recordShareStorageService.deleteMatching({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      criteria: { sourceId },
    });

    const recordSharesAfterDelete =
      await recordPermissionReadRepository.findRecordShares({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        objectMetadataId: personObjectMetadataId,
        recordIds: [PERSON_DATA_SEED_IDS.ID_1],
      });

    expect(recordSharesAfterDelete).toHaveLength(0);
  });
});
