import { randomUUID } from 'node:crypto';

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

  const withRepository = (
    work: (repository: WorkspaceRepository) => Promise<void>,
  ) => {
    const manager = getAppProviderByClassName<WorkspaceOrmManager>(
      'WorkspaceOrmManager',
    );

    return manager.executeInWorkspaceContext(
      () => work(manager.getRepositoryWithoutPermissionChecks(objectName)),
      buildSystemAuthContext(SEED_APPLE_WORKSPACE_ID),
    );
  };

  beforeAll(async () => {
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

  it('stores long composite columns and returns canonical ids in input order', () =>
    withRepository(async (repository) => {
      const firstId = randomUUID();
      const secondId = randomUUID();
      const firstEmail = {
        primaryEmail: 'first@example.com',
        additionalEmails: ['other@example.com'],
      };
      const secondEmail = {
        primaryEmail: 'second@example.com',
        additionalEmails: [],
      };

      await repository.insert([{ id: firstId }, { id: secondId }]);

      const result = await repository.updateMany([
        {
          criteria: firstId.replace(/-/g, ''),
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
});
