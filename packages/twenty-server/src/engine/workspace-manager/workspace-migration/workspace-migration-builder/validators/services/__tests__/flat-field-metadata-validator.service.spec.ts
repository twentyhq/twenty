import { randomUUID } from 'node:crypto';

import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { FieldMetadataType } from 'twenty-shared/types';

import { FieldMetadataExceptionCode } from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { FlatFieldMetadataTypeValidatorService } from 'src/engine/metadata-modules/flat-field-metadata/services/flat-field-metadata-type-validator.service';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { WorkspaceFeatureFlagsMapCacheService } from 'src/engine/metadata-modules/workspace-feature-flags-map-cache/workspace-feature-flags-map-cache.service';
import { FlatFieldMetadataValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-field-metadata-validator.service';

describe('Removing a non-nullable field default', () => {
  const validator = new FlatFieldMetadataValidatorService(
    new FlatFieldMetadataTypeValidatorService(),
  );
  const featureFlagsCache = new WorkspaceFeatureFlagsMapCacheService();
  const standard = TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER;
  const custom = randomUUID();

  const validate = ({
    owner = standard,
    caller = standard,
    isSystemBuild = true,
    isNullable = false,
    isAlreadyRequired = false,
  } = {}) => {
    const maps = createEmptyAllFlatEntityMaps();
    const object = getFlatObjectMetadataMock({
      universalIdentifier: randomUUID(),
    });
    const field = getFlatFieldMetadataMock({
      universalIdentifier: randomUUID(),
      objectMetadataId: object.id,
      objectMetadataUniversalIdentifier: object.universalIdentifier,
      applicationUniversalIdentifier: owner,
      type: FieldMetadataType.TEXT,
      isNullable,
      defaultValue: isAlreadyRequired ? null : "'text'",
    });

    maps.flatFieldMetadataMaps.byUniversalIdentifier[
      field.universalIdentifier
    ] = field;
    maps.flatObjectMetadataMaps.byUniversalIdentifier[
      object.universalIdentifier
    ] = object;

    return validator.validateFlatFieldMetadataUpdate({
      workspaceId: object.workspaceId,
      universalIdentifier: field.universalIdentifier,
      flatEntityUpdate: isAlreadyRequired
        ? { description: 'Updated description' }
        : { defaultValue: null, isNullable: false },
      optimisticFlatEntityMapsAndRelatedFlatEntityMaps: maps,
      finalFlatEntityMaps: maps.flatFieldMetadataMaps,
      additionalCacheDataMaps: {
        featureFlagsMap: featureFlagsCache.computeForCache({
          workspaceId: object.workspaceId,
          rows: { featureFlag: [] },
        }),
        billingEntitlements: {},
      },
      buildOptions: {
        isSystemBuild,
        applicationUniversalIdentifier: caller,
        workspaceCustomApplicationUniversalIdentifier: custom,
        flatApplicationMaps: { byId: {}, idByUniversalIdentifier: {} },
      },
    }).errors;
  };

  it('allows a standard migration on its own non-nullable field', () => {
    expect(validate()).toEqual([]);
  });

  it('allows unrelated edits once a field is required', () => {
    expect(
      validate({
        isSystemBuild: false,
        caller: custom,
        isAlreadyRequired: true,
      }),
    ).toEqual([]);
  });

  it.each([
    { isSystemBuild: false },
    { caller: custom },
    { owner: custom },
    { isNullable: true },
  ])('keeps the existing restriction for %j', (options) => {
    expect(validate(options)).toEqual([
      expect.objectContaining({
        code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
      }),
    ]);
  });
});
