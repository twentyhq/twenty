import { FeatureFlagKey, FieldMetadataType } from 'twenty-shared/types';
import { DataSource } from 'typeorm';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type CompiledStatement } from 'src/engine/workspace-query-executor/utils/compile-named-parameters.util';
import { NO_RECORD_READ_RESTRICTIONS } from 'src/engine/permissions/constants/no-record-read-restrictions.constant';
import { WorkspaceRepository } from 'src/engine/twenty-orm/repository/workspace-repository';
import { type WorkspaceTableShape } from 'src/engine/twenty-orm/table-shape/types/workspace-table-shape.type';

const OBJECT_METADATA_ID = 'delivery-object-id';

const buildField = (name: string, type: FieldMetadataType) =>
  getFlatFieldMetadataMock({
    id: `field-${name}`,
    universalIdentifier: `field-${name}`,
    objectMetadataId: OBJECT_METADATA_ID,
    name,
    type,
  });

const FIELDS = [
  buildField('id', FieldMetadataType.UUID),
  buildField('state', FieldMetadataType.TEXT),
  buildField('attachments', FieldMetadataType.FILES),
  buildField('emblem', FieldMetadataType.ICON),
  buildField('updatedAt', FieldMetadataType.DATE_TIME),
  buildField('deletedAt', FieldMetadataType.DATE_TIME),
];

const flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata> = {
  byUniversalIdentifier: Object.fromEntries(
    FIELDS.map((field) => [field.universalIdentifier, field]),
  ),
  universalIdentifierById: Object.fromEntries(
    FIELDS.map((field) => [field.id, field.universalIdentifier]),
  ),
  universalIdentifiersByApplicationId: {},
};

const flatObjectMetadata = getFlatObjectMetadataMock({
  id: OBJECT_METADATA_ID,
  universalIdentifier: OBJECT_METADATA_ID,
  nameSingular: 'delivery',
  namePlural: 'deliveries',
  isSystem: true,
  fieldIds: FIELDS.map((field) => field.id),
});

const flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata> = {
  byUniversalIdentifier: { [OBJECT_METADATA_ID]: flatObjectMetadata },
  universalIdentifierById: { [OBJECT_METADATA_ID]: OBJECT_METADATA_ID },
  universalIdentifiersByApplicationId: {},
};

const tableShape: WorkspaceTableShape = {
  objectMetadataId: OBJECT_METADATA_ID,
  nameSingular: 'delivery',
  schemaName: 'workspace_1wgvd1injqtife6y4rvfbu3h5',
  tableName: 'delivery',
  columnShapeByColumnName: Object.fromEntries(
    FIELDS.map((field) => [
      field.name,
      {
        columnName: field.name,
        fieldMetadataId: field.id,
        fieldName: field.name,
        fieldMetadataType: field.type,
      },
    ]),
  ),
  columnNames: FIELDS.map((field) => field.name),
  relationShapeByFieldName: {},
  hasDeletedAtColumn: true,
};

const DISABLED_FEATURE_FLAGS_MAP = Object.values(FeatureFlagKey).reduce<
  Record<string, boolean>
>((featureFlagsMap, featureFlagKey) => {
  featureFlagsMap[featureFlagKey] = false;

  return featureFlagsMap;
}, {});
const API_KEY_ID = 'api-key-id';
const ROLE_ID = 'role-id';

const getStatementKind = (statement: CompiledStatement) =>
  statement.text.split(' ')[0];

const buildRepository = ({
  shouldBypassPermissionChecks = true,
  shouldSkipEventEmission,
  statementResultsByKind = {},
  computedColumnShapes,
  readAccessCondition = true,
}: {
  shouldBypassPermissionChecks?: boolean;
  shouldSkipEventEmission: boolean;
  statementResultsByKind?: Record<string, Record<string, unknown>[][]>;
  computedColumnShapes?: WorkspaceTableShape['computedColumnShapes'];
  readAccessCondition?: boolean;
}) => {
  const executedStatements: CompiledStatement[] = [];
  const emitDatabaseBatchEvent = jest.fn();

  const repository = new WorkspaceRepository({
    tableShape: { ...tableShape, computedColumnShapes },
    flatObjectMetadata,
    internalContext: {
      workspaceId: 'workspace-id',
      featureFlagsMap: DISABLED_FEATURE_FLAGS_MAP,
      billingEntitlements: {},
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatIndexMaps: createEmptyFlatEntityMaps(),
      permissionsPrincipals: undefined,
      recordPermissions: {
        isReadDisabled: jest.fn().mockResolvedValue(false),
        canAccessSomeRecords: jest.fn().mockResolvedValue(true),
        assertCanRunOperationOrThrow: jest.fn(),
        buildReadRecordsAccessSQLCondition: jest
          .fn()
          .mockResolvedValue(readAccessCondition),
        buildWriteRecordsAccessSQLCondition: jest.fn().mockResolvedValue(true),
        assertCreatedRecordsMatchRowLevelPermissionsOrThrow: jest.fn(),
        assertUpdatesKeepRecordAccessOrThrow: jest.fn(),
        assertWrittenRecordsUpdatableOrThrow: jest.fn(),
      },
      recordFieldPermissions: {
        buildUnreadableFieldsSQLConditions: jest.fn().mockResolvedValue([]),
        findUnreadableFields: jest.fn().mockResolvedValue(new Set()),
      },
      recordAccessGroupWrite: {
        isWriteTransactionRequired: jest.fn().mockResolvedValue(false),
        isRecordsBeforeWriteRequired: jest.fn().mockResolvedValue(false),
        buildPlanBeforeRecordDeleted: jest.fn().mockResolvedValue([]),
        persistPlan: jest.fn(),
        recomputeAfterWrite: jest.fn().mockResolvedValue([]),
      },
      recordStock: {
        assertRecordStockAvailable: jest.fn(),
        acquireRecordStock: jest.fn(),
        releaseRecordStock: jest.fn(),
      },
      objectIdByNameSingular: { delivery: OBJECT_METADATA_ID },
      eventEmitterService: { emitDatabaseBatchEvent },
      coreDataSource: new DataSource({ type: 'postgres' }),
      recordReadRestrictions: NO_RECORD_READ_RESTRICTIONS,
    },
    authContext: {
      type: 'apiKey',
      apiKey: { id: API_KEY_ID },
      workspace: { id: 'workspace-id' },
    } as WorkspaceAuthContext,
    executor: {
      execute: async (statement: CompiledStatement) => {
        executedStatements.push(statement);

        return (
          statementResultsByKind[getStatementKind(statement)]?.shift() ?? []
        );
      },
    },
    permissionsPrincipals: {
      workspaceId: 'workspace-id',
      mainPrincipal: {
        type: 'apiKey',
        apiKeyId: 'api-key-id',
        roleIds: [ROLE_ID],
      },
      applicationPrincipal: { type: 'customApplication' },
    },
    shouldBypassPermissionChecks,
    shouldSkipEventEmission,
    tableShapeByObjectMetadataId: () => tableShape,
    flatObjectMetadataByObjectMetadataId: () => flatObjectMetadata,
    getRepositoryForObjectMetadataId: jest.fn(),
    isTransactional: false,
    runInNewTransaction: jest.fn(),
  });

  const getExecutedStatementKinds = () =>
    executedStatements.map(getStatementKind);

  return {
    repository,
    executedStatements,
    getExecutedStatementKinds,
    emitDatabaseBatchEvent,
  };
};

describe('WorkspaceRepository mutations', () => {
  describe('on a repository that bypasses permission checks and skips events', () => {
    it('should update without reading a before-image', async () => {
      const { repository, getExecutedStatementKinds } = buildRepository({
        shouldSkipEventEmission: true,
      });

      await repository.update({ id: 'delivery-id' }, { state: 'SENT' });

      expect(getExecutedStatementKinds()).toEqual(['UPDATE']);
    });

    it.each([
      ['delete', 'DELETE'],
      ['softDelete', 'UPDATE'],
      ['restore', 'UPDATE'],
    ] as const)(
      'should %s without reading a before-image',
      async (method, statementKind) => {
        const { repository, getExecutedStatementKinds } = buildRepository({
          shouldSkipEventEmission: true,
        });

        await repository[method]({ id: 'delivery-id' });

        expect(getExecutedStatementKinds()).toEqual([statementKind]);
      },
    );

    it('should still read the before-image when an update touches a files field', async () => {
      const { repository, getExecutedStatementKinds } = buildRepository({
        shouldSkipEventEmission: true,
      });

      await expect(
        repository.update({ id: 'delivery-id' }, { attachments: [] }),
      ).rejects.toThrow('Cannot update multiple records with files field');

      expect(getExecutedStatementKinds()).toEqual(['SELECT']);
    });
  });

  describe('on an icon field', () => {
    const STORED_EMBLEM = {
      iconName: 'IconBug',
      iconColor: 'red',
      emoji: null,
      backgroundColor: null,
      files: null,
    };

    it('should keep the stored properties an update by filter does not send', async () => {
      const { repository, executedStatements } = buildRepository({
        shouldSkipEventEmission: true,
        statementResultsByKind: {
          SELECT: [
            [{ delivery_id: 'delivery-id', delivery_emblem: STORED_EMBLEM }],
          ],
        },
      });

      await repository.update(
        { id: 'delivery-id' },
        { emblem: { iconColor: 'green' } },
      );

      const [, update] = executedStatements;

      expect(getStatementKind(update)).toBe('UPDATE');
      expect(update.values).toContain(
        JSON.stringify({ ...STORED_EMBLEM, iconColor: 'green' }),
      );
    });

    it('should keep the stored properties of each record in an update by id', async () => {
      const { repository, executedStatements } = buildRepository({
        shouldSkipEventEmission: true,
        statementResultsByKind: {
          SELECT: [
            [
              { delivery_id: 'first-id', delivery_emblem: STORED_EMBLEM },
              { delivery_id: 'second-id', delivery_emblem: null },
            ],
          ],
        },
      });

      await repository.updateMany([
        {
          criteria: 'first-id',
          partialEntity: { emblem: { iconColor: 'green' } },
        },
        { criteria: 'second-id', partialEntity: { emblem: { emoji: '🚀' } } },
      ]);

      const [, update] = executedStatements;

      expect(update.values).toEqual(
        expect.arrayContaining([
          JSON.stringify({ ...STORED_EMBLEM, iconColor: 'green' }),
          JSON.stringify({
            iconName: null,
            iconColor: null,
            emoji: '🚀',
            backgroundColor: null,
            files: null,
          }),
        ]),
      );
    });

    it('should keep what an earlier write to the same record sent in an update by id', async () => {
      const { repository, executedStatements } = buildRepository({
        shouldSkipEventEmission: true,
        statementResultsByKind: {
          SELECT: [
            [{ delivery_id: 'delivery-id', delivery_emblem: STORED_EMBLEM }],
          ],
        },
      });

      await repository.updateMany([
        {
          criteria: 'delivery-id',
          partialEntity: { emblem: { iconColor: 'green' } },
        },
        {
          criteria: 'delivery-id',
          partialEntity: { emblem: undefined, state: 'SENT' },
        },
        {
          criteria: 'delivery-id',
          partialEntity: { emblem: { backgroundColor: 'blue' } },
        },
      ]);

      const updates = executedStatements.filter(
        (statement) => getStatementKind(statement) === 'UPDATE',
      );

      expect(updates).toHaveLength(3);
      expect(updates[2].values).toContain(
        JSON.stringify({
          ...STORED_EMBLEM,
          iconColor: 'green',
          backgroundColor: 'blue',
        }),
      );
    });

    it('should refuse an update by filter that matches several records', async () => {
      const { repository, getExecutedStatementKinds } = buildRepository({
        shouldSkipEventEmission: true,
        statementResultsByKind: {
          SELECT: [
            [
              { delivery_id: 'first-id', delivery_emblem: STORED_EMBLEM },
              { delivery_id: 'second-id', delivery_emblem: null },
            ],
          ],
        },
      });

      await expect(
        repository.update(
          { state: 'SENT' },
          { emblem: { iconColor: 'green' } },
        ),
      ).rejects.toThrow('Cannot update multiple records with icon field');

      expect(getExecutedStatementKinds()).toEqual(['SELECT']);
    });
  });

  describe('updateMany', () => {
    it('should write records that set the same columns in one statement', async () => {
      const { repository, getExecutedStatementKinds } = buildRepository({
        shouldSkipEventEmission: true,
        statementResultsByKind: {
          UPDATE: [[{ delivery_id: 'second-id' }, { delivery_id: 'first-id' }]],
        },
      });

      const result = await repository.updateMany([
        { criteria: 'first-id', partialEntity: { state: 'SENT' } },
        { criteria: 'second-id', partialEntity: { state: 'LOST' } },
      ]);

      expect(getExecutedStatementKinds()).toEqual(['SELECT', 'UPDATE']);
      expect(result.generatedMaps).toEqual([
        { id: 'first-id' },
        { id: 'second-id' },
      ]);
    });

    it('should apply repeated writes to the same UUID in input order', async () => {
      const { repository, executedStatements } = buildRepository({
        shouldSkipEventEmission: true,
      });
      const id = 'aabbccdd-eeff-4000-8000-0123456789ab';

      await repository.updateMany([
        { criteria: id, partialEntity: { state: 'SENT' } },
        { criteria: id, partialEntity: { state: 'LOST' } },
      ]);

      const updates = executedStatements.filter(
        (statement) => getStatementKind(statement) === 'UPDATE',
      );

      expect(updates).toHaveLength(2);
      expect(updates[0].values).toContain('SENT');
      expect(updates[1].values).toContain('LOST');
    });

    it('should write records one by one when they set different columns', async () => {
      const { repository, getExecutedStatementKinds } = buildRepository({
        shouldSkipEventEmission: true,
      });

      await repository.updateMany([
        { criteria: 'first-id', partialEntity: { state: 'SENT' } },
        { criteria: 'second-id', partialEntity: { deletedAt: null } },
      ]);

      expect(getExecutedStatementKinds()).toEqual([
        'SELECT',
        'UPDATE',
        'UPDATE',
      ]);
    });

    it('should only write IDs returned by the permission-scoped lookup', async () => {
      const writableId = 'aabbccdd-eeff-4000-8000-0123456789ab';
      const deniedId = 'aabbccdd-eeff-4000-8000-0123456789ac';
      const { repository, executedStatements } = buildRepository({
        shouldBypassPermissionChecks: false,
        shouldSkipEventEmission: true,
        statementResultsByKind: {
          SELECT: [
            [{ delivery_id: writableId }],
            [{ delivery_id: writableId, delivery_state: 'PENDING' }],
          ],
          UPDATE: [[{ delivery_id: writableId }]],
        },
      });

      const result = await repository.updateMany([
        {
          criteria: writableId,
          partialEntity: { state: 'SENT' },
        },
        { criteria: deniedId, partialEntity: { state: 'LOST' } },
      ]);

      const updates = executedStatements.filter(
        (statement) => getStatementKind(statement) === 'UPDATE',
      );

      expect(result.generatedMaps).toEqual([{ id: writableId }]);
      expect(updates.map(({ values }) => values)).toEqual([
        ['SENT', [writableId]],
      ]);
    });

    it('should emit each record its own update event from one statement', async () => {
      const { repository, getExecutedStatementKinds, emitDatabaseBatchEvent } =
        buildRepository({
          shouldSkipEventEmission: false,
          statementResultsByKind: {
            SELECT: [
              [
                { delivery_id: 'first-id', delivery_state: 'PENDING' },
                { delivery_id: 'second-id', delivery_state: 'PENDING' },
              ],
              [
                { delivery_id: 'first-id', delivery_state: 'SENT' },
                { delivery_id: 'second-id', delivery_state: 'LOST' },
              ],
            ],
            UPDATE: [
              [{ delivery_id: 'first-id' }, { delivery_id: 'second-id' }],
            ],
          },
        });

      await repository.updateMany([
        { criteria: 'first-id', partialEntity: { state: 'SENT' } },
        { criteria: 'second-id', partialEntity: { state: 'LOST' } },
      ]);

      expect(getExecutedStatementKinds()).toEqual([
        'SELECT',
        'UPDATE',
        'SELECT',
      ]);
      expect(emitDatabaseBatchEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          events: [
            expect.objectContaining({
              recordId: 'first-id',
              properties: expect.objectContaining({
                before: expect.objectContaining({ state: 'PENDING' }),
                after: expect.objectContaining({ state: 'SENT' }),
              }),
            }),
            expect.objectContaining({
              recordId: 'second-id',
              properties: expect.objectContaining({
                before: expect.objectContaining({ state: 'PENDING' }),
                after: expect.objectContaining({ state: 'LOST' }),
              }),
            }),
          ],
        }),
      );
    });
  });

  describe('on a repository that emits events', () => {
    it('should read the before- and after-image around an update', async () => {
      const { repository, getExecutedStatementKinds } = buildRepository({
        shouldSkipEventEmission: false,
        statementResultsByKind: {
          UPDATE: [[{ delivery_id: 'delivery-id' }]],
        },
      });

      await repository.update({ id: 'delivery-id' }, { state: 'SENT' });

      expect(getExecutedStatementKinds()).toEqual([
        'SELECT',
        'UPDATE',
        'SELECT',
      ]);
    });

    it('should emit no event when a filtered update writes no rows', async () => {
      const { repository, emitDatabaseBatchEvent } = buildRepository({
        shouldSkipEventEmission: false,
        statementResultsByKind: {
          SELECT: [
            [{ delivery_id: 'delivery-id', delivery_state: 'PENDING' }],
            [],
          ],
          UPDATE: [[]],
        },
      });

      const result = await repository.update(
        { state: 'PENDING' },
        { state: 'SENT' },
      );

      expect(result.affected).toBe(0);
      expect(emitDatabaseBatchEvent).not.toHaveBeenCalled();
    });

    it('should recover an event only for the row returned by a filtered update', async () => {
      const { repository, emitDatabaseBatchEvent } = buildRepository({
        shouldSkipEventEmission: false,
        statementResultsByKind: {
          SELECT: [
            [
              { delivery_id: 'written-id', delivery_state: 'PENDING' },
              { delivery_id: 'skipped-id', delivery_state: 'PENDING' },
            ],
            [],
          ],
          UPDATE: [[{ delivery_id: 'written-id' }]],
        },
      });

      await repository.update({ state: 'PENDING' }, { state: 'SENT' });

      expect(emitDatabaseBatchEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          events: [
            expect.objectContaining({
              recordId: 'written-id',
              properties: expect.objectContaining({
                before: expect.objectContaining({ state: 'PENDING' }),
                after: expect.objectContaining({ state: 'SENT' }),
              }),
            }),
          ],
        }),
      );
    });

    it('should emit a destroy event only for the row returned by a filtered delete', async () => {
      const { repository, emitDatabaseBatchEvent } = buildRepository({
        shouldSkipEventEmission: false,
        statementResultsByKind: {
          SELECT: [
            [
              { delivery_id: 'written-id', delivery_state: 'PENDING' },
              { delivery_id: 'skipped-id', delivery_state: 'PENDING' },
            ],
          ],
          DELETE: [[{ delivery_id: 'written-id' }]],
        },
      });

      await repository.delete({ state: 'PENDING' });

      expect(emitDatabaseBatchEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          events: [expect.objectContaining({ recordId: 'written-id' })],
        }),
      );
    });

    it('should leave computed fields out of event records', async () => {
      const { repository, emitDatabaseBatchEvent } = buildRepository({
        shouldSkipEventEmission: false,
        computedColumnShapes: [
          { columnName: 'state', sqlType: 'text', dependencies: [] },
        ],
        statementResultsByKind: {
          SELECT: [[{ delivery_id: 'written-id', delivery_state: 'STALE' }]],
          DELETE: [[{ delivery_id: 'written-id' }]],
        },
      });

      await repository.delete({ id: 'written-id' });

      const [[{ events }]] = emitDatabaseBatchEvent.mock.calls;

      expect(events[0].properties.before).toEqual(
        expect.not.objectContaining({ state: expect.anything() }),
      );
      expect(events[0].properties.before).toHaveProperty('id', 'written-id');
    });

    it('should emit no event when a soft delete writes no rows', async () => {
      const { repository, emitDatabaseBatchEvent } = buildRepository({
        shouldSkipEventEmission: false,
        statementResultsByKind: {
          SELECT: [
            [{ delivery_id: 'delivery-id', delivery_deletedAt: null }],
            [
              {
                delivery_id: 'delivery-id',
                delivery_deletedAt: '2026-11-20T00:00:00.000Z',
              },
            ],
          ],
          UPDATE: [[]],
        },
      });

      await repository.softDelete({ id: 'delivery-id' });

      expect(emitDatabaseBatchEvent).not.toHaveBeenCalled();
    });

    it('should read the before-image before a delete', async () => {
      const { repository, getExecutedStatementKinds } = buildRepository({
        shouldSkipEventEmission: false,
      });

      await repository.delete({ id: 'delivery-id' });

      expect(getExecutedStatementKinds()).toEqual(['SELECT', 'DELETE']);
    });
  });

  describe('on a permission-scoped repository that skips events', () => {
    it('should read the before-image before an update', async () => {
      const { repository, getExecutedStatementKinds } = buildRepository({
        shouldBypassPermissionChecks: false,
        shouldSkipEventEmission: true,
      });

      await repository.update({ id: 'delivery-id' }, { state: 'SENT' });

      expect(getExecutedStatementKinds()).toEqual(['SELECT', 'UPDATE']);
    });

    it('should read the before-image before a delete', async () => {
      const { repository, getExecutedStatementKinds } = buildRepository({
        shouldBypassPermissionChecks: false,
        shouldSkipEventEmission: true,
      });

      await repository.delete({ id: 'delivery-id' });

      expect(getExecutedStatementKinds()).toEqual(['SELECT', 'DELETE']);
    });
  });
});

describe('WorkspaceRepository reads of an object with no readable record', () => {
  const buildUnreadableRepository = () =>
    buildRepository({
      shouldBypassPermissionChecks: false,
      shouldSkipEventEmission: true,
      readAccessCondition: false,
    });

  it('should refuse a direct query', async () => {
    const { repository, executedStatements } = buildUnreadableRepository();

    await expect(
      repository.createQueryBuilder('delivery').getMany(),
    ).rejects.toThrow('records of "delivery" are not readable through the API');
    expect(executedStatements).toHaveLength(0);
  });

  it('should match no record when the query reads denied records as empty', async () => {
    const { repository, executedStatements } = buildUnreadableRepository();

    await repository
      .createQueryBuilder('delivery')
      .readDeniedRecordsAsEmpty()
      .where({ state: 'SENT' })
      .orWhere({ state: 'LOST' })
      .getMany();

    expect(executedStatements).toHaveLength(1);
    expect(executedStatements[0].text).toMatch(/\) AND \(?1=0\)?/);
  });

  it('should keep reading denied records as empty on a clone', async () => {
    const { repository, executedStatements } = buildUnreadableRepository();

    await repository
      .createQueryBuilder('delivery')
      .readDeniedRecordsAsEmpty()
      .clone()
      .getMany();

    expect(executedStatements[0].text).toContain('1=0');
  });
});
