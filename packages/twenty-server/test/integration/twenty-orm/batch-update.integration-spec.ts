import { randomUUID } from 'node:crypto';
import { EventEmitter, once } from 'node:events';

import { waitForBlockedDatabaseQueryOrThrow } from 'test/integration/ai/utils/wait-for-blocked-database-query-or-throw.util';
import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import {
  cleanupTestObject,
  createTestFieldViaGraphql,
  createTestObjectViaGraphql,
} from 'test/integration/rest/utils/metadata-rest-api.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { FieldMetadataType } from 'twenty-shared/types';

import { type WorkspaceRepository } from 'src/engine/twenty-orm/repository/workspace-repository';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { type WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const EMAIL_FIELD_NAME =
  'customerContractRenewalNotificationRecipientEmailAddress';

describe('WorkspaceRepository.updateMany', () => {
  let objectMetadataId: string;
  let objectName: string;
  let workspaceOrmManager: WorkspaceOrmManager;

  const withRepository = (
    work: (repository: WorkspaceRepository) => Promise<void>,
  ) =>
    workspaceOrmManager.executeInWorkspaceContext(
      () =>
        work(
          workspaceOrmManager.getRepositoryWithoutPermissionChecks(objectName),
        ),
      buildSystemAuthContext(SEED_APPLE_WORKSPACE_ID),
    );

  beforeAll(async () => {
    workspaceOrmManager = getAppProviderByClassName<WorkspaceOrmManager>(
      'WorkspaceOrmManager',
    );
    const { id, input } = await createTestObjectViaGraphql();

    objectMetadataId = id;
    objectName = input.nameSingular;

    await createTestFieldViaGraphql(id, {
      type: FieldMetadataType.EMAILS,
      name: EMAIL_FIELD_NAME,
      label: 'Contract renewal recipient',
    });
    await createTestFieldViaGraphql(id, {
      type: FieldMetadataType.RAW_JSON,
      name: 'payload',
      label: 'Payload',
    });
    await createOneFieldMetadata({
      input: {
        objectMetadataId: id,
        name: 'externalReference',
        label: 'External Reference',
        type: FieldMetadataType.TEXT,
        isUnique: true,
      },
    });
  });

  afterAll(async () => {
    await cleanupTestObject(objectMetadataId);
  });

  it('stores long composite columns and returns records in input order', () =>
    withRepository(async (repository) => {
      const firstId = randomUUID();
      const secondId = randomUUID();
      const firstEmail = {
        primaryEmail: 'first@example.com',
        additionalEmails: ['other@example.com'],
        categories: null,
      };
      const secondEmail = {
        primaryEmail: 'second@example.com',
        additionalEmails: [],
        categories: null,
      };

      await repository.insert([{ id: firstId }, { id: secondId }]);

      const result = await repository.updateMany([
        {
          criteria: firstId,
          partialEntity: { [EMAIL_FIELD_NAME]: firstEmail },
        },
        {
          criteria: secondId,
          partialEntity: { [EMAIL_FIELD_NAME]: secondEmail },
        },
      ]);

      expect(result.affected).toBe(2);
      expect(result.generatedMaps.map(({ id }) => id)).toEqual([
        firstId,
        secondId,
      ]);
      expect(
        (await repository.findOneByOrFail({ id: firstId }))[EMAIL_FIELD_NAME],
      ).toEqual(firstEmail);
      expect(
        (await repository.findOneByOrFail({ id: secondId }))[EMAIL_FIELD_NAME],
      ).toEqual(secondEmail);
    }));

  it('preserves the distinction between JSON null and SQL NULL', () =>
    withRepository(async (repository) => {
      const jsonId = randomUUID();
      const emptyId = randomUUID();

      await repository.insert([{ id: jsonId }, { id: emptyId }]);
      await repository.updateMany([
        { criteria: jsonId, partialEntity: { payload: '1e400' } },
        { criteria: emptyId, partialEntity: { payload: null } },
      ]);

      expect(await repository.existsBy({ id: jsonId, payload: null })).toBe(
        false,
      );
      expect(await repository.existsBy({ id: emptyId, payload: null })).toBe(
        true,
      );
    }));

  it('releases a unique value before assigning it to the next record', () =>
    withRepository(async (repository) => {
      const [recipientId, ownerId] = [randomUUID(), randomUUID()].sort();

      await repository.insert([
        { id: recipientId, externalReference: 'recipient' },
        { id: ownerId, externalReference: 'original' },
      ]);
      await repository.updateMany([
        {
          criteria: ownerId,
          partialEntity: { externalReference: 'replacement' },
        },
        {
          criteria: recipientId,
          partialEntity: { externalReference: 'original' },
        },
      ]);

      expect(
        (await repository.findOneByOrFail({ id: ownerId })).externalReference,
      ).toBe('replacement');
      expect(
        (await repository.findOneByOrFail({ id: recipientId }))
          .externalReference,
      ).toBe('original');
    }));

  it('updates overlapping records in opposite input orders without a deadlock', () =>
    withRepository(async (repository) => {
      const [lowerId, higherId] = [randomUUID(), randomUUID()].sort();
      const inputs = (ids: string[]) =>
        ids.map((id, position) => ({
          criteria: id,
          partialEntity: { payload: { position } },
        }));

      await repository.insert([{ id: higherId }, { id: lowerId }]);

      const rowLock = new EventEmitter();
      const descendingWrite = once(rowLock, 'locked').then(() =>
        repository.updateMany(inputs([higherId, lowerId])),
      );
      const ascendingWrite = workspaceOrmManager.runInWorkspaceTransaction(
        async (scope) => {
          const writer = scope.getRepositoryWithoutPermissionChecks(objectName);
          const [{ pid }] = await writer
            .createQueryBuilder()
            .select('pg_backend_pid()', 'pid')
            .where({ id: lowerId })
            .forUpdate()
            .getRawMany<{ pid: number }>();

          rowLock.emit('locked');
          await waitForBlockedDatabaseQueryOrThrow(pid);

          return writer.updateMany(inputs([lowerId, higherId]));
        },
      );

      const [ascendingResult, descendingResult] = await Promise.all([
        ascendingWrite,
        descendingWrite,
      ]);

      expect(ascendingResult.generatedMaps.map(({ id }) => id)).toEqual([
        lowerId,
        higherId,
      ]);
      expect(descendingResult.generatedMaps.map(({ id }) => id)).toEqual([
        higherId,
        lowerId,
      ]);
      expect(
        (await repository.findOneByOrFail({ id: lowerId })).payload,
      ).toEqual({ position: 1 });
      expect(
        (await repository.findOneByOrFail({ id: higherId })).payload,
      ).toEqual({ position: 0 });
    }));
});
