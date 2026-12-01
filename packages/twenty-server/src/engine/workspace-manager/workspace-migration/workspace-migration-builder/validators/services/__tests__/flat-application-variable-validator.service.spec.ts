import { FeatureFlagKey } from 'twenty-shared/types';
import { v4 } from 'uuid';

import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type WorkspaceMigrationBuilderAdditionalCacheDataMaps } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-builder-additional-cache-data-maps.type';
import { type UniversalFlatApplicationVariable } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-application-variable.type';
import { addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/add-universal-flat-entity-to-universal-flat-entity-maps-through-mutation-or-throw.util';
import { type UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';
import { FlatApplicationVariableValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-application-variable-validator.service';

const WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER = v4();
const OTHER_APPLICATION_UNIVERSAL_IDENTIFIER = v4();
const KEY_MUST_BE_UNIQUE_MESSAGE = 'Application variable key must be unique';
const now = new Date().toISOString();

const buildApplicationVariable = (
  applicationUniversalIdentifier: string,
): UniversalFlatApplicationVariable =>
  ({
    universalIdentifier: v4(),
    applicationUniversalIdentifier,
    key: 'API_KEY',
    label: 'API key',
    description: '',
    isSecret: false,
    isDeprecated: false,
    isRequired: false,
    options: null,
    scope: 'WORKSPACE',
    defaultValue: null,
    createdAt: now,
    updatedAt: now,
  }) as UniversalFlatApplicationVariable;

const buildFeatureFlagsMap =
  (): WorkspaceMigrationBuilderAdditionalCacheDataMaps['featureFlagsMap'] =>
    Object.values(FeatureFlagKey).reduce(
      (featureFlagsMap, key) => ({ ...featureFlagsMap, [key]: false }),
      {} as WorkspaceMigrationBuilderAdditionalCacheDataMaps['featureFlagsMap'],
    );

const buildValidationArgs = (
  existingApplicationVariables: UniversalFlatApplicationVariable[],
): Omit<
  UniversalFlatEntityValidationArgs<'applicationVariable'>,
  'flatEntityToValidate'
> => {
  const optimisticFlatEntityMapsAndRelatedFlatEntityMaps =
    createEmptyAllFlatEntityMaps();

  for (const applicationVariable of existingApplicationVariables) {
    addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
      universalFlatEntity: applicationVariable,
      universalFlatEntityMapsToMutate:
        optimisticFlatEntityMapsAndRelatedFlatEntityMaps.flatApplicationVariableMaps,
    });
  }

  return {
    additionalCacheDataMaps: {
      featureFlagsMap: buildFeatureFlagsMap(),
      billingEntitlements: {},
    },
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
    remainingFlatEntityMapsToValidate: createEmptyFlatEntityMaps(),
    workspaceId: v4(),
    buildOptions: {
      isSystemBuild: false,
      applicationUniversalIdentifier:
        WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
      workspaceCustomApplicationUniversalIdentifier:
        WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
      flatApplicationMaps: { byId: {}, idByUniversalIdentifier: {} },
    },
  };
};

describe('FlatApplicationVariableValidatorService', () => {
  const validator = new FlatApplicationVariableValidatorService();

  const getCreationErrorMessages = ({
    existingApplicationVariables,
    applicationVariableToCreate,
  }: {
    existingApplicationVariables: UniversalFlatApplicationVariable[];
    applicationVariableToCreate: UniversalFlatApplicationVariable;
  }) =>
    validator
      .validateFlatApplicationVariableCreation({
        ...buildValidationArgs(existingApplicationVariables),
        flatEntityToValidate: applicationVariableToCreate,
      })
      .errors.map(({ message }) => message);

  it('should reject a key already used by another variable of the same application', () => {
    expect(
      getCreationErrorMessages({
        existingApplicationVariables: [
          buildApplicationVariable(
            WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
          ),
        ],
        applicationVariableToCreate: buildApplicationVariable(
          WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
        ),
      }),
    ).toContain(KEY_MUST_BE_UNIQUE_MESSAGE);
  });

  it('should accept a key already used by a variable of another application', () => {
    expect(
      getCreationErrorMessages({
        existingApplicationVariables: [
          buildApplicationVariable(OTHER_APPLICATION_UNIVERSAL_IDENTIFIER),
        ],
        applicationVariableToCreate: buildApplicationVariable(
          WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
        ),
      }),
    ).toEqual([]);
  });
});
