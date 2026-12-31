import { FieldMetadataType } from 'twenty-shared/types';

import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatIndexMetadata } from 'src/engine/metadata-modules/flat-index-metadata/types/flat-index-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getFlatIndexMetadataMock } from 'src/engine/metadata-modules/flat-index-metadata/__mocks__/get-flat-index-metadata.mock';
import { findDependentFieldAndIndexDeletions } from 'src/engine/metadata-modules/metadata-side-effect/utils/find-dependent-field-and-index-deletions.util';

const DEAL = 'deal-object';
const TICKET = 'ticket-object';

const buildField = (
  universalIdentifier: string,
  overrides: Partial<FlatFieldMetadata> = {},
) =>
  getFlatFieldMetadataMock({
    universalIdentifier,
    objectMetadataId: TICKET,
    objectMetadataUniversalIdentifier: TICKET,
    type: FieldMetadataType.RELATION,
    ...overrides,
  });

const buildIndex = (
  universalIdentifier: string,
  fieldUniversalIdentifiers: string[],
) =>
  getFlatIndexMetadataMock({
    universalIdentifier,
    objectMetadataId: TICKET,
    objectMetadataUniversalIdentifier: TICKET,
    applicationUniversalIdentifier: 'support-app',
    universalFlatIndexFieldMetadatas: fieldUniversalIdentifiers.map(
      (fieldMetadataUniversalIdentifier) => ({
        fieldMetadataUniversalIdentifier,
      }),
    ) as FlatIndexMetadata['universalFlatIndexFieldMetadatas'],
  });

const toRecord = <TEntity extends { universalIdentifier: string }>(
  entities: TEntity[],
) =>
  Object.fromEntries(
    entities.map((entity) => [entity.universalIdentifier, entity]),
  );

const toOperations = <TEntity extends { universalIdentifier: string }>({
  toDelete = [],
  toUpdate = [],
}: {
  toDelete?: TEntity[];
  toUpdate?: TEntity[];
}) => ({
  flatEntityToCreate: {},
  flatEntityToUpdate: toRecord(toUpdate),
  flatEntityToDelete: toRecord(toDelete),
});

const DEAL_DELETION = toOperations({
  toDelete: [{ universalIdentifier: DEAL } as FlatObjectMetadata],
});

const findDeletions = ({
  operations,
  fields,
  indexes = [],
}: {
  operations: AllFlatEntityOperationRecordByMetadataName;
  fields: FlatFieldMetadata[];
  indexes?: FlatIndexMetadata[];
}) =>
  findDependentFieldAndIndexDeletions({
    allFlatEntityOperationRecordByMetadataName: operations,
    flatFieldMetadataMaps: {
      byUniversalIdentifier: toRecord(fields),
      universalIdentifierById: {},
      universalIdentifiersByApplicationId: {},
    },
    flatIndexMaps: {
      byUniversalIdentifier: toRecord(indexes),
      universalIdentifierById: {},
      universalIdentifiersByApplicationId: {},
    },
  }).map(({ parentDeletionUniversalIdentifier, operations }) => [
    parentDeletionUniversalIdentifier,
    ...Object.keys(operations.fieldMetadata?.flatEntityToDelete ?? {}),
    ...Object.keys(operations.index?.flatEntityToDelete ?? {}),
  ]);

describe('findDependentFieldAndIndexDeletions', () => {
  it('should delete fields on or targeting a deleted object, with their indexes', () => {
    expect(
      findDeletions({
        operations: { objectMetadata: DEAL_DELETION },
        fields: [
          buildField('ticket-deal', {
            relationTargetObjectMetadataUniversalIdentifier: DEAL,
          }),
          buildField('deal-tickets', {
            objectMetadataUniversalIdentifier: DEAL,
          }),
          buildField('ticket-name'),
        ],
        indexes: [
          buildIndex('deal-and-name', ['ticket-name', 'ticket-deal']),
          buildIndex('name', ['ticket-name']),
        ],
      }),
    ).toEqual([
      [DEAL, 'ticket-deal'],
      [DEAL, 'deal-tickets'],
      ['ticket-deal', 'deal-and-name'],
    ]);
  });

  it('should delete the counterpart and the indexes of a deleted field', () => {
    const deletedField = buildField('company-ticket');

    expect(
      findDeletions({
        operations: {
          fieldMetadata: toOperations({ toDelete: [deletedField] }),
        },
        fields: [
          deletedField,
          buildField('ticket-companies', {
            relationTargetFieldMetadataUniversalIdentifier: 'company-ticket',
          }),
        ],
        indexes: [buildIndex('admin-index', ['company-ticket'])],
      }),
    ).toEqual([
      ['company-ticket', 'ticket-companies'],
      ['company-ticket', 'admin-index'],
    ]);
  });

  it('should leave out system fields and entities the caller already handles', () => {
    const targetingDeal = {
      relationTargetObjectMetadataUniversalIdentifier: DEAL,
    };
    const deletedField = buildField('deleted', targetingDeal);
    const updatedField = buildField('updated', targetingDeal);
    const updatedIndex = buildIndex('updated-index', ['deleted']);

    expect(
      findDeletions({
        operations: {
          objectMetadata: DEAL_DELETION,
          fieldMetadata: toOperations({
            toDelete: [deletedField],
            toUpdate: [updatedField],
          }),
          index: toOperations({ toUpdate: [updatedIndex] }),
        },
        fields: [
          deletedField,
          updatedField,
          buildField('system', { ...targetingDeal, isSystemSideEffect: true }),
        ],
        indexes: [updatedIndex],
      }),
    ).toEqual([]);
  });

  it('should do nothing when no object or field is deleted', () => {
    expect(
      findDeletions({
        operations: {},
        fields: [
          buildField('ticket-deal', {
            relationTargetObjectMetadataUniversalIdentifier: DEAL,
          }),
        ],
      }),
    ).toEqual([]);
  });
});
