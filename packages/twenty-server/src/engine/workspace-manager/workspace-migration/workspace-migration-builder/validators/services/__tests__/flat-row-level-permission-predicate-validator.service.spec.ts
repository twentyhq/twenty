/* @license Enterprise */

import {
  type FieldMetadataFormulaEvaluation,
  FieldMetadataType,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';

import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type WorkspaceMigrationBuilderAdditionalCacheDataMaps } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-builder-additional-cache-data-maps.type';
import { type UniversalFlatRowLevelPermissionPredicate } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-row-level-permission-predicate.type';
import { type FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { type UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';
import { FlatRowLevelPermissionPredicateValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-row-level-permission-predicate-validator.service';

const APPLICATION_UNIVERSAL_IDENTIFIER = 'application';
const NOW = '2026-01-01T00:00:00.000Z';

const buildPredicate = (
  overrides: Partial<UniversalFlatRowLevelPermissionPredicate> = {},
): UniversalFlatRowLevelPermissionPredicate => ({
  universalIdentifier: 'predicate',
  applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  objectMetadataUniversalIdentifier: 'opportunity',
  roleUniversalIdentifier: 'role',
  fieldMetadataUniversalIdentifier: 'isWon',
  relationFieldMetadataUniversalIdentifier: null,
  workspaceMemberFieldMetadataUniversalIdentifier: null,
  workspaceMemberRelationFieldMetadataUniversalIdentifier: null,
  workspaceMemberRelationFilterFieldMetadataUniversalIdentifier: null,
  workspaceMemberRelationFilterValues: null,
  rowLevelPermissionPredicateGroupUniversalIdentifier: null,
  rowLevelPermissionRuleUniversalIdentifier: null,
  operand: RowLevelPermissionPredicateOperand.IS,
  value: 'true',
  subFieldName: null,
  workspaceMemberSubFieldName: null,
  positionInRowLevelPermissionPredicateGroup: null,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  ...overrides,
});

const buildValidationArgs = ({
  isMineEvaluation,
  existingPredicate,
}: {
  isMineEvaluation: FieldMetadataFormulaEvaluation;
  existingPredicate?: UniversalFlatRowLevelPermissionPredicate;
}): Omit<
  UniversalFlatEntityValidationArgs<'rowLevelPermissionPredicate'>,
  'flatEntityToValidate'
> => {
  const optimisticFlatEntityMapsAndRelatedFlatEntityMaps =
    createEmptyAllFlatEntityMaps();

  optimisticFlatEntityMapsAndRelatedFlatEntityMaps.flatFieldMetadataMaps.byUniversalIdentifier =
    {
      isWon: getFlatFieldMetadataMock({
        universalIdentifier: 'isWon',
        name: 'isWon',
        type: FieldMetadataType.BOOLEAN,
        objectMetadataId: 'opportunity',
      }),
      isMine: getFlatFieldMetadataMock({
        universalIdentifier: 'isMine',
        name: 'isMine',
        type: FieldMetadataType.BOOLEAN,
        objectMetadataId: 'opportunity',
        formula: {
          expression: 'isDefined(owner)',
          evaluation: isMineEvaluation,
        },
      }),
    };

  return {
    additionalCacheDataMaps: {
      featureFlagsMap:
        {} as WorkspaceMigrationBuilderAdditionalCacheDataMaps['featureFlagsMap'],
      billingEntitlements: {},
    },
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      ...optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
      flatRowLevelPermissionPredicateMaps: {
        ...createEmptyFlatEntityMaps(),
        byUniversalIdentifier: { predicate: existingPredicate },
      },
    },
    remainingFlatEntityMapsToValidate: createEmptyFlatEntityMaps(),
    workspaceId: 'workspace-id',
    buildOptions: {
      isSystemBuild: false,
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      workspaceCustomApplicationUniversalIdentifier:
        APPLICATION_UNIVERSAL_IDENTIFIER,
      flatApplicationMaps: { byId: {}, idByUniversalIdentifier: {} },
    },
  };
};

const listComputedOnReadErrorMessages = ({
  errors,
}: {
  errors: { message: string }[];
}) =>
  errors
    .map(({ message }) => message)
    .filter((message) => message.includes('computed on read'));

const COMPUTED_ON_READ_ERROR_MESSAGE =
  'Field "isMine" is a formula computed on read, it has no stored value to compare';

describe('FlatRowLevelPermissionPredicateValidatorService', () => {
  const validator = new FlatRowLevelPermissionPredicateValidatorService();

  describe('creation', () => {
    const validate = ({
      predicate,
      isMineEvaluation,
    }: {
      predicate: UniversalFlatRowLevelPermissionPredicate;
      isMineEvaluation: FieldMetadataFormulaEvaluation;
    }) =>
      listComputedOnReadErrorMessages(
        validator.validateFlatRowLevelPermissionPredicateCreation({
          ...buildValidationArgs({ isMineEvaluation }),
          flatEntityToValidate: predicate,
        }),
      );

    it.each([
      'fieldMetadataUniversalIdentifier',
      'workspaceMemberFieldMetadataUniversalIdentifier',
      'workspaceMemberRelationFilterFieldMetadataUniversalIdentifier',
    ] as const)(
      'refuses a formula computed on read as %s',
      (fieldReferenceProperty) => {
        expect(
          validate({
            predicate: buildPredicate({ [fieldReferenceProperty]: 'isMine' }),
            isMineEvaluation: 'QUERY_TIME',
          }),
        ).toEqual([COMPUTED_ON_READ_ERROR_MESSAGE]);
      },
    );

    it('accepts a formula whose value is stored', () => {
      expect(
        validate({
          predicate: buildPredicate({
            fieldMetadataUniversalIdentifier: 'isMine',
          }),
          isMineEvaluation: 'WRITE_TIME',
        }),
      ).toEqual([]);
    });
  });

  describe('update of a predicate already using a formula computed on read', () => {
    const validate = (
      flatEntityUpdate: FlatEntityUpdateValidationArgs<'rowLevelPermissionPredicate'>['flatEntityUpdate'],
    ) =>
      listComputedOnReadErrorMessages(
        validator.validateFlatRowLevelPermissionPredicateUpdate({
          ...buildValidationArgs({
            isMineEvaluation: 'QUERY_TIME',
            existingPredicate: buildPredicate({
              fieldMetadataUniversalIdentifier: 'isMine',
            }),
          }),
          universalIdentifier: 'predicate',
          flatEntityUpdate,
          finalFlatEntityMaps: createEmptyFlatEntityMaps(),
        }),
      );

    it('refuses a new value', () => {
      expect(validate({ value: 'false' })).toEqual([
        COMPUTED_ON_READ_ERROR_MESSAGE,
      ]);
    });

    it('accepts a new position', () => {
      expect(
        validate({ positionInRowLevelPermissionPredicateGroup: 2 }),
      ).toEqual([]);
    });
  });
});
