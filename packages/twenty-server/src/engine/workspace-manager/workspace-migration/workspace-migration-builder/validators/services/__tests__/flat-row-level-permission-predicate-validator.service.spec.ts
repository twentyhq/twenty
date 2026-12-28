/* @license Enterprise */

import {
  type FieldMetadataFormulaEvaluation,
  FieldMetadataType,
} from 'twenty-shared/types';

import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getUniversalFlatRowLevelPermissionPredicateMock } from 'src/engine/metadata-modules/flat-row-level-permission-predicate/__mocks__/get-universal-flat-row-level-permission-predicate.mock';
import { type UniversalFlatRowLevelPermissionPredicate } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-row-level-permission-predicate.type';
import { type FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { type UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';
import { FlatRowLevelPermissionPredicateValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-row-level-permission-predicate-validator.service';

const APPLICATION_UNIVERSAL_IDENTIFIER = 'application';

const buildPredicate = (
  overrides: Partial<UniversalFlatRowLevelPermissionPredicate> = {},
) =>
  getUniversalFlatRowLevelPermissionPredicateMock({
    universalIdentifier: 'predicate',
    applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    objectMetadataUniversalIdentifier: 'opportunity',
    roleUniversalIdentifier: 'role',
    fieldMetadataUniversalIdentifier: 'isWon',
    value: 'true',
    ...overrides,
  });

const buildValidationArgs = ({
  isMineEvaluation,
  existingPredicate,
}: {
  isMineEvaluation: FieldMetadataFormulaEvaluation;
  existingPredicate?: UniversalFlatRowLevelPermissionPredicate;
}): Pick<
  UniversalFlatEntityValidationArgs<'rowLevelPermissionPredicate'>,
  'optimisticFlatEntityMapsAndRelatedFlatEntityMaps' | 'buildOptions'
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
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      ...optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
      flatRowLevelPermissionPredicateMaps: {
        ...createEmptyFlatEntityMaps(),
        byUniversalIdentifier: { predicate: existingPredicate },
      },
    },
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

  describe('update', () => {
    const validate = ({
      existingFieldUniversalIdentifier,
      flatEntityUpdate,
    }: {
      existingFieldUniversalIdentifier: 'isWon' | 'isMine';
      flatEntityUpdate: FlatEntityUpdateValidationArgs<'rowLevelPermissionPredicate'>['flatEntityUpdate'];
    }) =>
      listComputedOnReadErrorMessages(
        validator.validateFlatRowLevelPermissionPredicateUpdate({
          ...buildValidationArgs({
            isMineEvaluation: 'QUERY_TIME',
            existingPredicate: buildPredicate({
              fieldMetadataUniversalIdentifier:
                existingFieldUniversalIdentifier,
            }),
          }),
          universalIdentifier: 'predicate',
          flatEntityUpdate,
        }),
      );

    it('refuses moving to a formula computed on read', () => {
      expect(
        validate({
          existingFieldUniversalIdentifier: 'isWon',
          flatEntityUpdate: { fieldMetadataUniversalIdentifier: 'isMine' },
        }),
      ).toEqual([COMPUTED_ON_READ_ERROR_MESSAGE]);
    });

    it('refuses a new value when it already uses a formula computed on read', () => {
      expect(
        validate({
          existingFieldUniversalIdentifier: 'isMine',
          flatEntityUpdate: { value: 'false' },
        }),
      ).toEqual([COMPUTED_ON_READ_ERROR_MESSAGE]);
    });

    it('accepts a new position when it already uses a formula computed on read', () => {
      expect(
        validate({
          existingFieldUniversalIdentifier: 'isMine',
          flatEntityUpdate: { positionInRowLevelPermissionPredicateGroup: 2 },
        }),
      ).toEqual([]);
    });
  });
});
