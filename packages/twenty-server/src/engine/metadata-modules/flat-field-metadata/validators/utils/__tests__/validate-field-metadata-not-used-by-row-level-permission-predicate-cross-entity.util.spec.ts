import {
  type FieldMetadataFormulaEvaluation,
  FieldMetadataType,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { FieldMetadataExceptionCode } from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { validateFieldMetadataNotUsedByRowLevelPermissionPredicateCrossEntity } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/validate-field-metadata-not-used-by-row-level-permission-predicate-cross-entity.util';
import { getUniversalFlatRowLevelPermissionPredicateMock } from 'src/engine/metadata-modules/flat-row-level-permission-predicate/__mocks__/get-universal-flat-row-level-permission-predicate.mock';
import { type OrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { WORKSPACE_MIGRATION_ACTION_TYPE } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/constants/workspace-migration-action-type.constant';

const COMPANY_OBJECT_UNIVERSAL_IDENTIFIER = 'company-object';
const TERRITORY_FIELD_UNIVERSAL_IDENTIFIER = 'territory-field';
const PREDICATE_UNIVERSAL_IDENTIFIER = 'territory-predicate';
const ROLE_UNIVERSAL_IDENTIFIER = 'sales-role';

type PredicateReferenceProperty =
  | 'rowLevelPermissionPredicateUniversalIdentifiers'
  | 'relationRowLevelPermissionPredicateUniversalIdentifiers'
  | 'workspaceMemberRowLevelPermissionPredicateUniversalIdentifiers';

type WorkspaceMemberReferenceProperty =
  | 'workspaceMemberRelationFieldMetadataUniversalIdentifier'
  | 'workspaceMemberRelationFilterFieldMetadataUniversalIdentifier';

const buildTerritoryField = ({
  referenceProperty,
  evaluation,
}: {
  referenceProperty: PredicateReferenceProperty | null;
  evaluation: FieldMetadataFormulaEvaluation;
}) =>
  getFlatFieldMetadataMock({
    universalIdentifier: TERRITORY_FIELD_UNIVERSAL_IDENTIFIER,
    objectMetadataId: COMPANY_OBJECT_UNIVERSAL_IDENTIFIER,
    objectMetadataUniversalIdentifier: COMPANY_OBJECT_UNIVERSAL_IDENTIFIER,
    type: FieldMetadataType.TEXT,
    name: 'territory',
    formula: { expression: 'address.addressCountry', evaluation },
    ...(isDefined(referenceProperty)
      ? { [referenceProperty]: [PREDICATE_UNIVERSAL_IDENTIFIER] }
      : {}),
  });

const buildFieldMaps = (field: ReturnType<typeof buildTerritoryField>) => ({
  ...createEmptyFlatEntityMaps(),
  byUniversalIdentifier: { [TERRITORY_FIELD_UNIVERSAL_IDENTIFIER]: field },
});

const buildPredicateMaps = ({
  hasPredicate,
  comparedFieldUniversalIdentifier = TERRITORY_FIELD_UNIVERSAL_IDENTIFIER,
  workspaceMemberReferenceProperty,
}: {
  hasPredicate: boolean;
  comparedFieldUniversalIdentifier?: string;
  workspaceMemberReferenceProperty: WorkspaceMemberReferenceProperty | null;
}) => {
  if (!hasPredicate) {
    return createEmptyFlatEntityMaps();
  }

  const predicate = getUniversalFlatRowLevelPermissionPredicateMock({
    universalIdentifier: PREDICATE_UNIVERSAL_IDENTIFIER,
    roleUniversalIdentifier: ROLE_UNIVERSAL_IDENTIFIER,
    objectMetadataUniversalIdentifier: COMPANY_OBJECT_UNIVERSAL_IDENTIFIER,
    fieldMetadataUniversalIdentifier: comparedFieldUniversalIdentifier,
  });

  if (isDefined(workspaceMemberReferenceProperty)) {
    predicate[workspaceMemberReferenceProperty] =
      TERRITORY_FIELD_UNIVERSAL_IDENTIFIER;
  }

  return {
    ...createEmptyFlatEntityMaps(),
    byUniversalIdentifier: { [PREDICATE_UNIVERSAL_IDENTIFIER]: predicate },
  };
};

const buildFieldActions = ({
  action,
  fromTerritoryField,
  toTerritoryField,
}: {
  action: 'delete' | 'computeOnRead';
  fromTerritoryField: ReturnType<typeof buildTerritoryField>;
  toTerritoryField: ReturnType<typeof buildTerritoryField>;
}): OrchestratorActionsReport['fieldMetadata'] => {
  if (action === 'delete') {
    return {
      create: [],
      update: [],
      delete: [
        {
          type: WORKSPACE_MIGRATION_ACTION_TYPE.delete,
          metadataName: 'fieldMetadata',
          universalIdentifier: TERRITORY_FIELD_UNIVERSAL_IDENTIFIER,
          flatEntity: fromTerritoryField,
        },
      ],
    };
  }

  return {
    create: [],
    delete: [],
    update: [
      {
        type: WORKSPACE_MIGRATION_ACTION_TYPE.update,
        metadataName: 'fieldMetadata',
        universalIdentifier: TERRITORY_FIELD_UNIVERSAL_IDENTIFIER,
        update: { formula: toTerritoryField.formula },
      },
    ],
  };
};

const buildDeleteActions = (universalIdentifiers: string[]) =>
  universalIdentifiers.map((universalIdentifier) => ({ universalIdentifier }));

const validate = ({
  action = 'delete',
  referenceProperty = 'rowLevelPermissionPredicateUniversalIdentifiers',
  deletedPredicateUniversalIdentifiers = [],
  deletedRoleUniversalIdentifiers = [],
  deletedObjectUniversalIdentifiers = [],
  predicateLocation = 'none',
  comparedFieldUniversalIdentifierAfterMigration,
  workspaceMemberReferenceProperty = null,
  workspaceMemberReferencePropertyAfterMigration = workspaceMemberReferenceProperty,
}: {
  action?: 'delete' | 'computeOnRead';
  referenceProperty?: PredicateReferenceProperty | null;
  deletedPredicateUniversalIdentifiers?: string[];
  deletedRoleUniversalIdentifiers?: string[];
  deletedObjectUniversalIdentifiers?: string[];
  predicateLocation?: 'none' | 'migrationMaps' | 'workspaceMapsOnly';
  comparedFieldUniversalIdentifierAfterMigration?: string;
  workspaceMemberReferenceProperty?: WorkspaceMemberReferenceProperty | null;
  workspaceMemberReferencePropertyAfterMigration?: WorkspaceMemberReferenceProperty | null;
}) => {
  const fromTerritoryField = buildTerritoryField({
    referenceProperty,
    evaluation: 'WRITE_TIME',
  });
  const toTerritoryField = buildTerritoryField({
    referenceProperty,
    evaluation: 'QUERY_TIME',
  });

  return validateFieldMetadataNotUsedByRowLevelPermissionPredicateCrossEntity({
    fromFlatFieldMetadataMaps: buildFieldMaps(fromTerritoryField),
    workspaceFlatRowLevelPermissionPredicateMaps: buildPredicateMaps({
      hasPredicate: predicateLocation !== 'none',
      workspaceMemberReferenceProperty,
    }),
    optimisticUniversalFlatMaps: {
      flatFieldMetadataMaps: buildFieldMaps(toTerritoryField),
      flatRowLevelPermissionPredicateMaps: buildPredicateMaps({
        hasPredicate: predicateLocation === 'migrationMaps',
        comparedFieldUniversalIdentifier:
          comparedFieldUniversalIdentifierAfterMigration,
        workspaceMemberReferenceProperty:
          workspaceMemberReferencePropertyAfterMigration,
      }),
    },
    orchestratorActionsReport: {
      fieldMetadata: buildFieldActions({
        action,
        fromTerritoryField,
        toTerritoryField,
      }),
      rowLevelPermissionPredicate: {
        delete: buildDeleteActions(deletedPredicateUniversalIdentifiers),
      },
      role: { delete: buildDeleteActions(deletedRoleUniversalIdentifiers) },
      objectMetadata: {
        delete: buildDeleteActions(deletedObjectUniversalIdentifiers),
      },
    },
  }).fieldMetadata;
};

describe('validateFieldMetadataNotUsedByRowLevelPermissionPredicateCrossEntity', () => {
  it('accepts deleting a field no row-level permission predicate uses', () => {
    expect(validate({ referenceProperty: null })).toEqual([]);
  });

  it.each([
    'rowLevelPermissionPredicateUniversalIdentifiers',
    'relationRowLevelPermissionPredicateUniversalIdentifiers',
    'workspaceMemberRowLevelPermissionPredicateUniversalIdentifiers',
  ] as const)(
    'rejects deleting a field a predicate references through %s',
    (referenceProperty) => {
      const errors = validate({ referenceProperty });

      expect(errors).toHaveLength(1);
      expect(errors[0].errors).toEqual([
        expect.objectContaining({
          code: FieldMetadataExceptionCode.FIELD_MUTATION_NOT_ALLOWED,
        }),
      ]);
    },
  );

  it.each([
    'workspaceMemberRelationFieldMetadataUniversalIdentifier',
    'workspaceMemberRelationFilterFieldMetadataUniversalIdentifier',
  ] as const)(
    'rejects deleting a field a predicate reads on the member side through %s',
    (workspaceMemberReferenceProperty) => {
      expect(
        validate({
          referenceProperty: null,
          predicateLocation: 'migrationMaps',
          workspaceMemberReferenceProperty,
        }),
      ).toHaveLength(1);
    },
  );

  it.each([
    'workspaceMemberRelationFieldMetadataUniversalIdentifier',
    'workspaceMemberRelationFilterFieldMetadataUniversalIdentifier',
  ] as const)(
    'rejects the deletion when the predicate stops reading the field through %s in the same migration, as the database drops it with the field first',
    (workspaceMemberReferenceProperty) => {
      expect(
        validate({
          referenceProperty: null,
          predicateLocation: 'migrationMaps',
          workspaceMemberReferenceProperty,
          workspaceMemberReferencePropertyAfterMigration: null,
        }),
      ).toHaveLength(1);
    },
  );

  it('rejects the deletion when the predicate reading the member side belongs to another application than the build', () => {
    expect(
      validate({
        referenceProperty: null,
        predicateLocation: 'workspaceMapsOnly',
        workspaceMemberReferenceProperty:
          'workspaceMemberRelationFieldMetadataUniversalIdentifier',
      }),
    ).toHaveLength(1);
  });

  it('accepts the deletion when the predicate is deleted in the same migration', () => {
    expect(
      validate({
        deletedPredicateUniversalIdentifiers: [PREDICATE_UNIVERSAL_IDENTIFIER],
      }),
    ).toEqual([]);
  });

  it('accepts the deletion when the field object is deleted in the same migration', () => {
    expect(
      validate({
        deletedObjectUniversalIdentifiers: [
          COMPANY_OBJECT_UNIVERSAL_IDENTIFIER,
        ],
      }),
    ).toEqual([]);
  });

  it('accepts the deletion when the predicate role is deleted in the same migration', () => {
    expect(
      validate({
        predicateLocation: 'migrationMaps',
        deletedRoleUniversalIdentifiers: [ROLE_UNIVERSAL_IDENTIFIER],
      }),
    ).toEqual([]);
  });

  it('rejects the deletion when the role of a predicate outside the migration maps is not deleted', () => {
    expect(
      validate({
        deletedRoleUniversalIdentifiers: [ROLE_UNIVERSAL_IDENTIFIER],
      }),
    ).toHaveLength(1);
  });

  it('rejects computing on read a formula a predicate uses', () => {
    const errors = validate({
      action: 'computeOnRead',
      predicateLocation: 'migrationMaps',
    });

    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({
      type: 'update',
      errors: [{ code: FieldMetadataExceptionCode.FIELD_MUTATION_NOT_ALLOWED }],
    });
  });

  it('accepts computing the formula on read when the predicate moves to another field in the same migration', () => {
    expect(
      validate({
        action: 'computeOnRead',
        predicateLocation: 'migrationMaps',
        comparedFieldUniversalIdentifierAfterMigration: 'stored-field',
      }),
    ).toEqual([]);
  });

  it('rejects the deletion when the predicate moves to another field in the same migration, as the database drops it with the field first', () => {
    expect(
      validate({
        predicateLocation: 'migrationMaps',
        comparedFieldUniversalIdentifierAfterMigration: 'stored-field',
      }),
    ).toHaveLength(1);
  });

  it('accepts computing the formula on read when the predicate is deleted in the same migration', () => {
    expect(
      validate({
        action: 'computeOnRead',
        deletedPredicateUniversalIdentifiers: [PREDICATE_UNIVERSAL_IDENTIFIER],
      }),
    ).toEqual([]);
  });
});
