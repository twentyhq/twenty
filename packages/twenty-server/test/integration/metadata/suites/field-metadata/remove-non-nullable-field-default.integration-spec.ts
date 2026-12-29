import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { type ApplicationService } from 'src/engine/core-modules/application/application.service';
import { FieldMetadataExceptionCode } from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { type FlatFieldMetadataValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-field-metadata-validator.service';

describe('Removing a non-nullable field default', () => {
  const validate = async ({
    isStandardOwner = true,
    isStandardCaller = true,
    isSystemBuild = true,
    isNullable = false,
    isAlreadyRequired = false,
  } = {}) => {
    const validator =
      getAppProviderByClassName<FlatFieldMetadataValidatorService>(
        'FlatFieldMetadataValidatorService',
      );
    const { workspaceCustomFlatApplication } =
      await getAppProviderByClassName<ApplicationService>(
        'ApplicationService',
      ).findWorkspaceTwentyStandardAndCustomApplicationOrThrow({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
      });
    const {
      flatFieldMetadataMaps,
      flatObjectMetadataMaps,
      flatApplicationMaps,
      featureFlagsMap,
      billingEntitlements,
    } = await getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).getOrRecompute(SEED_APPLE_WORKSPACE_ID, [
      'flatFieldMetadataMaps',
      'flatObjectMetadataMaps',
      'flatApplicationMaps',
      'featureFlagsMap',
      'billingEntitlements',
    ]);
    const { universalIdentifier } = STANDARD_OBJECTS.call.fields.direction;
    const direction =
      findFlatEntityByUniversalIdentifierOrThrow<FlatFieldMetadata>({
        flatEntityMaps: flatFieldMetadataMaps,
        universalIdentifier,
      });
    const maps = createEmptyAllFlatEntityMaps();

    maps.flatFieldMetadataMaps.byUniversalIdentifier[universalIdentifier] = {
      ...direction,
      applicationUniversalIdentifier: isStandardOwner
        ? direction.applicationUniversalIdentifier
        : workspaceCustomFlatApplication.universalIdentifier,
      isNullable,
      defaultValue: isAlreadyRequired ? null : "'INBOUND'",
    };
    maps.flatObjectMetadataMaps = flatObjectMetadataMaps;

    return validator.validateFlatFieldMetadataUpdate({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      universalIdentifier,
      flatEntityUpdate: isAlreadyRequired
        ? { description: 'Updated description' }
        : { defaultValue: null, isNullable: false },
      optimisticFlatEntityMapsAndRelatedFlatEntityMaps: maps,
      finalFlatEntityMaps: maps.flatFieldMetadataMaps,
      additionalCacheDataMaps: { featureFlagsMap, billingEntitlements },
      buildOptions: {
        isSystemBuild,
        applicationUniversalIdentifier: isStandardCaller
          ? TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER
          : workspaceCustomFlatApplication.universalIdentifier,
        workspaceCustomApplicationUniversalIdentifier:
          workspaceCustomFlatApplication.universalIdentifier,
        flatApplicationMaps,
      },
    }).errors;
  };

  it('allows a standard migration on its own non-nullable field', async () => {
    expect(await validate()).toEqual([]);
  });

  it('allows unrelated edits once a field is required', async () => {
    expect(
      await validate({
        isSystemBuild: false,
        isStandardCaller: false,
        isAlreadyRequired: true,
      }),
    ).toEqual([]);
  });

  it.each([
    { isSystemBuild: false },
    { isStandardCaller: false },
    { isStandardOwner: false },
    { isNullable: true },
  ])('keeps the existing restriction for %j', async (options) => {
    expect(await validate(options)).toEqual([
      expect.objectContaining({
        code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
      }),
    ]);
  });
});
