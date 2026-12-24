import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatIndexMetadataMock } from 'src/engine/metadata-modules/flat-index-metadata/__mocks__/get-flat-index-metadata.mock';
import { canUpdateRecordsInOneStatement } from 'src/engine/twenty-orm/repository/utils/can-update-records-in-one-statement.util';

const batch = {
  records: [{ id: 'one' }, { id: 'two' }],
  distinctUpdatedColumns: [['score']],
  columnShapeByColumnName: {
    score: { fieldMetadataId: 'score-field' },
    emailsPrimaryEmail: { fieldMetadataId: 'emails-field' },
    ownerId: { fieldMetadataId: 'owner-field' },
    deletedAt: { fieldMetadataId: 'deleted-at-field' },
    updatedAt: { fieldMetadataId: 'updated-at-field' },
  },
  indexMetadataIds: [],
  flatIndexMaps: createEmptyFlatEntityMaps(),
};

const withIndex = ({
  fieldIds,
  indexWhereClause = null,
  isUnique = true,
}: {
  fieldIds: string[];
  indexWhereClause?: string | null;
  isUnique?: boolean;
}) => {
  const index = getFlatIndexMetadataMock({
    universalIdentifier: 'index',
    applicationUniversalIdentifier: 'app',
    objectMetadataId: 'object',
    objectMetadataUniversalIdentifier: 'object',
    isUnique,
    indexWhereClause,
    flatIndexFieldMetadatas: fieldIds.map((fieldMetadataId, order) => ({
      id: fieldMetadataId,
      indexMetadataId: 'index',
      workspaceId: 'workspace',
      fieldMetadataId,
      subFieldName: null,
      order,
      createdAt: '',
      updatedAt: '',
    })),
  });

  return {
    indexMetadataIds: [index.id],
    flatIndexMaps: addFlatEntityToFlatEntityMapsOrThrow({
      flatEntity: index,
      flatEntityMaps: createEmptyFlatEntityMaps(),
    }),
  };
};

describe('canUpdateRecordsInOneStatement', () => {
  it('batches a shared set of columns on distinct records', () => {
    expect(canUpdateRecordsInOneStatement(batch)).toBe(true);
  });

  it.each([
    { records: [] },
    { records: [{ id: 'one' }] },
    { records: [{ id: 'one' }, { id: 'one' }] },
    { distinctUpdatedColumns: [['score'], ['ownerId']] },
    { distinctUpdatedColumns: [[]] },
    { distinctUpdatedColumns: [['missing']] },
    { indexMetadataIds: ['missing'] },
  ])('keeps ineligible batches on the per-record path', (changes) => {
    expect(canUpdateRecordsInOneStatement({ ...batch, ...changes })).toBe(
      false,
    );
  });

  it('limits bound values including the record ids', () => {
    const records = Array.from({ length: 16_001 }, (_, index) => ({
      id: String(index),
    }));

    expect(canUpdateRecordsInOneStatement({ ...batch, records })).toBe(false);
  });

  it.each(['emailsPrimaryEmail', 'ownerId'])(
    'preserves input order for %s in a composite unique index',
    (column) => {
      expect(
        canUpdateRecordsInOneStatement({
          ...batch,
          ...withIndex({ fieldIds: ['emails-field', 'owner-field'] }),
          distinctUpdatedColumns: [[column]],
        }),
      ).toBe(false);
    },
  );

  it('checks automatically maintained timestamps against unique indexes', () => {
    expect(
      canUpdateRecordsInOneStatement({
        ...batch,
        ...withIndex({ fieldIds: ['updated-at-field'] }),
      }),
    ).toBe(false);
  });

  it('preserves input order for changes to partial unique index membership', () => {
    const liveIndex = withIndex({
      fieldIds: ['owner-field'],
      indexWhereClause: '"deletedAt" IS NULL',
    });

    expect(canUpdateRecordsInOneStatement({ ...batch, ...liveIndex })).toBe(
      true,
    );
    expect(
      canUpdateRecordsInOneStatement({
        ...batch,
        ...liveIndex,
        distinctUpdatedColumns: [['deletedAt']],
      }),
    ).toBe(false);
  });

  it('preserves input order for changes to a column read by a composed nullness predicate', () => {
    const liveSetOwnerIndex = withIndex({
      fieldIds: ['emails-field', 'owner-field'],
      indexWhereClause: '"deletedAt" IS NULL AND "ownerId" IS NOT NULL',
    });

    expect(
      canUpdateRecordsInOneStatement({ ...batch, ...liveSetOwnerIndex }),
    ).toBe(true);
    expect(
      canUpdateRecordsInOneStatement({
        ...batch,
        ...liveSetOwnerIndex,
        distinctUpdatedColumns: [['deletedAt']],
      }),
    ).toBe(false);
  });

  it('keeps unknown unique predicates on the per-record path', () => {
    const index = {
      fieldIds: ['owner-field'],
      indexWhereClause: '"score" > 0',
    };

    expect(
      canUpdateRecordsInOneStatement({ ...batch, ...withIndex(index) }),
    ).toBe(false);
    expect(
      canUpdateRecordsInOneStatement({
        ...batch,
        ...withIndex({ ...index, isUnique: false }),
      }),
    ).toBe(true);
  });
});
