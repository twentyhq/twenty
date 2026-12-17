import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { ALL_METADATA_NAME } from 'twenty-shared/metadata';
import { isFieldMetadataTypeWithDefaultValue } from 'twenty-shared/types';
import { isDefined, isMorphRelationHead } from 'twenty-shared/utils';

import { FieldMetadataExceptionCode } from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { FLAT_FIELD_METADATA_RELATION_PROPERTIES_TO_COMPARE } from 'src/engine/metadata-modules/flat-field-metadata/constants/flat-field-metadata-relation-properties-to-compare.constant';
import { FlatFieldMetadataTypeValidatorService } from 'src/engine/metadata-modules/flat-field-metadata/services/flat-field-metadata-type-validator.service';
import { FlatFieldMetadataRelationPropertiesToCompare } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata-relation-properties-to-compare.type';
import { isFlatFieldMetadataNameSyncedWithLabel } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-name-synced-with-label.util';
import { isFlatFieldMetadataRequiredOnCreate } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-required-on-create.util';
import { isMorphOrRelationUniversalFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { validateFlatFieldMetadataDisabledFieldPermissionActions } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/validate-flat-field-metadata-disabled-field-permission-actions.util';
import { validateFlatFieldMetadataFormula } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/validate-flat-field-metadata-formula.util';
import { validateCompositeFlatFieldMetadataColumnNamesAvailability } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/validate-composite-flat-field-metadata-column-names-availability.util';
import { validateFlatFieldMetadataNameAvailability } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/validate-flat-field-metadata-name-availability.util';
import { validateFlatFieldMetadataNameReadByFormulas } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/validate-flat-field-metadata-name-read-by-formulas.util';
import { validateFlatFieldMetadataName } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/validate-flat-field-metadata-name.util';
import { validateSearchableFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/validate-searchable-flat-field-metadata.util';
import { belongsToTwentyStandardApp } from 'src/engine/metadata-modules/utils/belongs-to-twenty-standard-app.util';
import { isCallerTwentyStandardApp } from 'src/engine/metadata-modules/utils/is-caller-twenty-standard-app.util';
import { UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';
import { FailedFlatEntityValidation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getEmptyFlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/utils/get-flat-entity-validation-error.util';
import { FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { FlatEntityCreationValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-creation-validation-args.type';
import { UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import { readAuthoredOverrideEntry } from 'src/engine/metadata-modules/overrides/utils/read-authored-override-entry.util';

@Injectable()
export class FlatFieldMetadataValidatorService {
  constructor(
    private readonly flatFieldMetadataTypeValidatorService: FlatFieldMetadataTypeValidatorService,
  ) {}

  validateFlatFieldMetadataUpdate({
    universalIdentifier,
    flatEntityUpdate,
    finalFlatEntityMaps,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatFieldMetadataMaps: optimisticFlatFieldMetadataMaps,
      flatObjectMetadataMaps,
    },
    workspaceId,
    buildOptions,
    additionalCacheDataMaps,
  }: FlatEntityUpdateValidationArgs<
    typeof ALL_METADATA_NAME.fieldMetadata
  >): FailedFlatEntityValidation<'fieldMetadata', 'update'> {
    const existingFlatFieldMetadataToUpdate =
      findFlatEntityByUniversalIdentifier({
        universalIdentifier,
        flatEntityMaps: optimisticFlatFieldMetadataMaps,
      });

    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier,
      },
      metadataName: 'fieldMetadata',
      type: 'update',
    });

    if (!isDefined(existingFlatFieldMetadataToUpdate)) {
      validationResult.errors.push({
        code: FieldMetadataExceptionCode.FIELD_METADATA_NOT_FOUND,
        message: 'field metadata to update not found',
        userFriendlyMessage: msg`Field to update not found`,
      });

      return validationResult;
    }

    const flatFieldMetadataToValidate = {
      ...existingFlatFieldMetadataToUpdate,
      ...flatEntityUpdate,
    };

    validationResult.flatEntityMinimalInformation = {
      ...validationResult.flatEntityMinimalInformation,
      name: flatFieldMetadataToValidate.name,
      objectMetadataUniversalIdentifier:
        flatFieldMetadataToValidate.objectMetadataUniversalIdentifier,
    };

    const SYSTEM_FIELD_ALLOWED_UPDATE_PROPERTIES = [
      'universalSettings',
      'isActive',
    ] as const satisfies (keyof UniversalFlatFieldMetadata)[];

    if (
      !buildOptions.isSystemBuild &&
      existingFlatFieldMetadataToUpdate.isSystem
    ) {
      const { overrides: updatedOverrides, ...columnUpdate } = flatEntityUpdate;

      const disallowedColumnProperties = Object.keys(columnUpdate).filter(
        (property) =>
          !SYSTEM_FIELD_ALLOWED_UPDATE_PROPERTIES.includes(
            property as (typeof SYSTEM_FIELD_ALLOWED_UPDATE_PROPERTIES)[number],
          ),
      );

      const callerEntry = isDefined(updatedOverrides)
        ? readAuthoredOverrideEntry<Record<string, unknown>>({
            metadataName: 'fieldMetadata',
            overrides: updatedOverrides,
            authorUniversalIdentifier:
              buildOptions.applicationUniversalIdentifier,
            workspaceCustomApplicationUniversalIdentifier:
              buildOptions.applicationUniversalIdentifier,
          })
        : undefined;
      const disallowedOverriddenProperties = Object.keys(
        callerEntry ?? {},
      ).filter((property) => property !== 'isActive');

      const disallowedProperties = [
        ...new Set([
          ...disallowedColumnProperties,
          ...disallowedOverriddenProperties,
        ]),
      ];

      if (disallowedProperties.length > 0) {
        validationResult.errors.push({
          code: FieldMetadataExceptionCode.FIELD_MUTATION_NOT_ALLOWED,
          message: `System fields only allow updating: ${SYSTEM_FIELD_ALLOWED_UPDATE_PROPERTIES.join(', ')}. Forbidden properties: ${disallowedProperties.join(', ')}`,
          userFriendlyMessage: msg`System fields cannot be updated`,
        });
      }
    }

    const flatObjectMetadata = findFlatEntityByUniversalIdentifier({
      universalIdentifier:
        flatFieldMetadataToValidate.objectMetadataUniversalIdentifier,
      flatEntityMaps: flatObjectMetadataMaps,
    });

    if (!isDefined(flatObjectMetadata)) {
      validationResult.errors.push({
        code: FieldMetadataExceptionCode.OBJECT_METADATA_NOT_FOUND,
        message: 'field metadata to update object metadata not found',
        userFriendlyMessage: msg`Object related to field to update not found`,
      });

      return validationResult;
    }

    if (
      !isDefined(
        flatObjectMetadata.labelIdentifierFieldMetadataUniversalIdentifier,
      )
    ) {
      validationResult.errors.push({
        code: FieldMetadataExceptionCode.LABEL_IDENTIFIER_FIELD_METADATA_ID_NOT_FOUND,
        message: 'Label identifier field metadata id does not exist',
        userFriendlyMessage: msg`Object related to updated field does not have a label identifier`,
      });
    } else if (
      flatObjectMetadata.labelIdentifierFieldMetadataUniversalIdentifier ===
        flatFieldMetadataToValidate.universalIdentifier &&
      (isDefined(flatEntityUpdate.isActive) ||
        isDefined(flatEntityUpdate.overrides)) &&
      resolveEffectiveFlatEntityProperty({
        metadataName: 'fieldMetadata',
        flatEntity: flatFieldMetadataToValidate,
        property: 'isActive',
      }) === false
    ) {
      validationResult.errors.push({
        code: FieldMetadataExceptionCode.LABEL_IDENTIFIER_FIELD_METADATA_ID_NOT_FOUND,
        message: 'Label identifier field metadata cannot be deactivated',
        userFriendlyMessage: msg`Label identifier field cannot be deactivated`,
      });
    }

    if (isDefined(flatEntityUpdate.isSearchable)) {
      validationResult.errors.push(
        ...validateSearchableFlatFieldMetadata({
          flatFieldMetadataToValidate,
          flatObjectMetadata,
          flatFieldMetadataMaps: optimisticFlatFieldMetadataMaps,
        }),
      );
    }

    // Should be moved in relation field validator
    if (
      isMorphOrRelationUniversalFlatFieldMetadata(flatFieldMetadataToValidate)
    ) {
      const updatedProperties = Object.keys(flatEntityUpdate);
      const relationNonEditableUpdatedProperties = updatedProperties.filter(
        (property) =>
          !FLAT_FIELD_METADATA_RELATION_PROPERTIES_TO_COMPARE.includes(
            property as FlatFieldMetadataRelationPropertiesToCompare,
          ),
      );

      if (relationNonEditableUpdatedProperties.length > 0) {
        validationResult.errors.push({
          code: FieldMetadataExceptionCode.FIELD_MUTATION_NOT_ALLOWED,
          message: `Forbidden updated properties for relation field metadata: ${relationNonEditableUpdatedProperties.join(', ')}`,
          userFriendlyMessage: msg`Forbidden updated properties for relation field metadata`,
        });
      }
    }

    if (isDefined(flatEntityUpdate.name)) {
      validationResult.errors.push(
        ...validateFlatFieldMetadataName({
          name: flatFieldMetadataToValidate.name,
          buildOptions,
        }),
        ...validateFlatFieldMetadataNameAvailability({
          name: flatFieldMetadataToValidate.name,
          universalFlatFieldMetadataMaps: optimisticFlatFieldMetadataMaps,
          universalFlatObjectMetadata: flatObjectMetadata,
          buildOptions,
        }),
        ...validateCompositeFlatFieldMetadataColumnNamesAvailability({
          name: flatFieldMetadataToValidate.name,
          type: flatFieldMetadataToValidate.type,
          universalFlatFieldMetadataMaps: optimisticFlatFieldMetadataMaps,
          universalFlatObjectMetadata: flatObjectMetadata,
        }),
        ...validateFlatFieldMetadataNameReadByFormulas({
          universalIdentifier: flatFieldMetadataToValidate.universalIdentifier,
          name: flatFieldMetadataToValidate.name,
          universalFlatFieldMetadataMaps: optimisticFlatFieldMetadataMaps,
        }),
      );
    }

    if (
      flatFieldMetadataToValidate.isLabelSyncedWithName &&
      !isFlatFieldMetadataNameSyncedWithLabel({
        flatFieldMetadata: flatFieldMetadataToValidate,
        buildOptions,
      })
    ) {
      validationResult.errors.push({
        code: FieldMetadataExceptionCode.FIELD_MUTATION_NOT_ALLOWED,
        message: `Name is not synced with label.`,
        userFriendlyMessage: msg`Updated field name is not synced with label`,
      });
    }

    // Dropping a default on an already non-nullable column needs no backfill.
    const canRemoveStandardFieldDefault =
      buildOptions.isSystemBuild &&
      isCallerTwentyStandardApp(buildOptions) &&
      belongsToTwentyStandardApp(existingFlatFieldMetadataToUpdate) &&
      existingFlatFieldMetadataToUpdate.isNullable === false;

    if (
      isFieldMetadataTypeWithDefaultValue(flatFieldMetadataToValidate.type) &&
      isFlatFieldMetadataRequiredOnCreate(flatFieldMetadataToValidate) &&
      !isFlatFieldMetadataRequiredOnCreate(existingFlatFieldMetadataToUpdate) &&
      !canRemoveStandardFieldDefault
    ) {
      validationResult.errors.push({
        code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
        message: 'Default value cannot be null for non-nullable fields',
        userFriendlyMessage: msg`Default value cannot be null.`,
      });
    }

    validationResult.errors.push(
      ...validateFlatFieldMetadataDisabledFieldPermissionActions(
        flatFieldMetadataToValidate,
      ),
      ...validateFlatFieldMetadataFormula({
        flatFieldMetadataToValidate,
        universalFlatObjectMetadataMaps: flatObjectMetadataMaps,
        // Read in their target state, so a formula and one it reads can be fixed in the same build
        universalFlatFieldMetadataMaps: finalFlatEntityMaps,
        existingFormula: existingFlatFieldMetadataToUpdate.formula,
      }),
    );

    const fieldMetadataTypeValidationErrors =
      this.flatFieldMetadataTypeValidatorService.validateFlatFieldMetadataTypeSpecificities(
        {
          update: flatEntityUpdate,
          optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
            flatFieldMetadataMaps: optimisticFlatFieldMetadataMaps,
            flatObjectMetadataMaps,
          },
          flatEntityToValidate: flatFieldMetadataToValidate,
          buildOptions,
          remainingFlatEntityMapsToValidate: createEmptyFlatEntityMaps(),
          workspaceId,
          additionalCacheDataMaps,
        },
      );

    if (fieldMetadataTypeValidationErrors.length > 0) {
      validationResult.errors.push(...fieldMetadataTypeValidationErrors);
    }

    return validationResult;
  }

  validateFlatFieldMetadataDeletion({
    remainingFlatEntityMapsToValidate,
    flatEntityToValidate: { universalIdentifier },
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatFieldMetadataMaps: optimisticFlatFieldMetadataMaps,
      flatObjectMetadataMaps,
    },
    buildOptions,
  }: UniversalFlatEntityValidationArgs<
    typeof ALL_METADATA_NAME.fieldMetadata
  >): FailedFlatEntityValidation<'fieldMetadata', 'delete'> {
    const flatFieldMetadataToDelete = findFlatEntityByUniversalIdentifier({
      universalIdentifier,
      flatEntityMaps: optimisticFlatFieldMetadataMaps,
    });

    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier,
      },
      metadataName: 'fieldMetadata',
      type: 'delete',
    });

    if (!isDefined(flatFieldMetadataToDelete)) {
      validationResult.errors.push({
        code: FieldMetadataExceptionCode.FIELD_METADATA_NOT_FOUND,
        message: 'Field metadata to delete not found',
        userFriendlyMessage: msg`Field metadata to delete not found`,
      });

      return validationResult;
    }

    validationResult.flatEntityMinimalInformation = {
      ...validationResult.flatEntityMinimalInformation,
      name: flatFieldMetadataToDelete.name,
      objectMetadataUniversalIdentifier:
        flatFieldMetadataToDelete.objectMetadataUniversalIdentifier,
    };

    const relatedFlatObjectMetadata = findFlatEntityByUniversalIdentifier({
      universalIdentifier:
        flatFieldMetadataToDelete.objectMetadataUniversalIdentifier,
      flatEntityMaps: flatObjectMetadataMaps,
    });

    const parentObjectMetadataHasBeenDeleted = !isDefined(
      relatedFlatObjectMetadata,
    );

    if (
      !buildOptions.isSystemBuild &&
      isDefined(relatedFlatObjectMetadata) &&
      isMorphRelationHead(flatFieldMetadataToDelete)
    ) {
      const hasRemainingTargets =
        relatedFlatObjectMetadata.fieldUniversalIdentifiers.some(
          (fieldUniversalIdentifier) =>
            fieldUniversalIdentifier !== universalIdentifier &&
            optimisticFlatFieldMetadataMaps.byUniversalIdentifier[
              fieldUniversalIdentifier
            ]?.morphId === flatFieldMetadataToDelete.morphId &&
            !isDefined(
              remainingFlatEntityMapsToValidate.byUniversalIdentifier[
                fieldUniversalIdentifier
              ],
            ),
        );

      if (hasRemainingTargets) {
        validationResult.errors.push({
          code: FieldMetadataExceptionCode.FIELD_MUTATION_NOT_ALLOWED,
          message: 'Delete the morph field together with its targets',
          userFriendlyMessage: msg`Delete the relation field together with its targets`,
        });
      }
    }

    if (
      !buildOptions.isSystemBuild &&
      flatFieldMetadataToDelete.isSystem &&
      !parentObjectMetadataHasBeenDeleted
    ) {
      validationResult.errors.push({
        code: FieldMetadataExceptionCode.FIELD_MUTATION_NOT_ALLOWED,
        message: 'System fields cannot be deleted',
        userFriendlyMessage: msg`System fields cannot be deleted`,
      });
    }

    if (
      isDefined(relatedFlatObjectMetadata) &&
      relatedFlatObjectMetadata.labelIdentifierFieldMetadataUniversalIdentifier ===
        flatFieldMetadataToDelete.universalIdentifier
    ) {
      validationResult.errors.push({
        code: FieldMetadataExceptionCode.FIELD_MUTATION_NOT_ALLOWED,
        message:
          'Cannot delete, please update the label identifier field first',
        userFriendlyMessage: msg`Cannot delete, please update the label identifier field first`,
      });
    }

    return validationResult;
  }

  validateFlatFieldMetadataCreation({
    flatEntityToValidate: flatFieldMetadataToValidate,
    finalFlatEntityMaps,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatFieldMetadataMaps: optimisticFlatFieldMetadataMaps,
      flatObjectMetadataMaps,
    },
    workspaceId,
    buildOptions,
    remainingFlatEntityMapsToValidate,
    additionalCacheDataMaps,
  }: FlatEntityCreationValidationArgs<
    typeof ALL_METADATA_NAME.fieldMetadata
  >): FailedFlatEntityValidation<'fieldMetadata', 'create'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier: flatFieldMetadataToValidate.universalIdentifier,
        name: flatFieldMetadataToValidate.name,
        objectMetadataUniversalIdentifier:
          flatFieldMetadataToValidate.objectMetadataUniversalIdentifier,
      },
      metadataName: 'fieldMetadata',
      type: 'create',
    });

    const parentFlatObjectMetadata = findFlatEntityByUniversalIdentifier({
      universalIdentifier:
        flatFieldMetadataToValidate.objectMetadataUniversalIdentifier,
      flatEntityMaps: flatObjectMetadataMaps,
    });

    if (!isDefined(parentFlatObjectMetadata)) {
      validationResult.errors.push({
        code: FieldMetadataExceptionCode.OBJECT_METADATA_NOT_FOUND,
        message: 'Object metadata not found',
        userFriendlyMessage: msg`Field to create related object not found`,
      });
    } else {
      if (
        isDefined(
          findFlatEntityByUniversalIdentifier({
            universalIdentifier:
              flatFieldMetadataToValidate.universalIdentifier,
            flatEntityMaps: optimisticFlatFieldMetadataMaps,
          }),
        )
      ) {
        validationResult.errors.push({
          code: FieldMetadataExceptionCode.FIELD_ALREADY_EXISTS,
          message:
            'Field with same universal identifier already exists in object',
          userFriendlyMessage: msg`Field already exists`,
        });
      }

      if (parentFlatObjectMetadata.isRemote === true) {
        validationResult.errors.push({
          code: FieldMetadataExceptionCode.FIELD_MUTATION_NOT_ALLOWED,
          message: 'Remote objects are read-only',
          userFriendlyMessage: msg`Remote objects are not production ready yet`,
        });
      }

      validationResult.errors.push(
        ...validateFlatFieldMetadataNameAvailability({
          name: flatFieldMetadataToValidate.name,
          universalFlatFieldMetadataMaps: optimisticFlatFieldMetadataMaps,
          universalFlatObjectMetadata: parentFlatObjectMetadata,
          buildOptions,
        }),
        ...validateCompositeFlatFieldMetadataColumnNamesAvailability({
          name: flatFieldMetadataToValidate.name,
          type: flatFieldMetadataToValidate.type,
          universalFlatFieldMetadataMaps: optimisticFlatFieldMetadataMaps,
          universalFlatObjectMetadata: parentFlatObjectMetadata,
        }),
      );

      if (
        flatFieldMetadataToValidate.isSearchable === true &&
        !buildOptions.isSystemBuild &&
        parentFlatObjectMetadata.labelIdentifierFieldMetadataUniversalIdentifier !==
          flatFieldMetadataToValidate.universalIdentifier
      ) {
        validationResult.errors.push(
          ...validateSearchableFlatFieldMetadata({
            flatFieldMetadataToValidate,
            flatObjectMetadata: parentFlatObjectMetadata,
            flatFieldMetadataMaps: optimisticFlatFieldMetadataMaps,
            remainingFlatFieldMetadataMaps: remainingFlatEntityMapsToValidate,
          }),
        );
      }
    }

    if (
      flatFieldMetadataToValidate.isLabelSyncedWithName &&
      !isFlatFieldMetadataNameSyncedWithLabel({
        flatFieldMetadata: flatFieldMetadataToValidate,
        buildOptions,
      })
    ) {
      validationResult.errors.push({
        code: FieldMetadataExceptionCode.NAME_NOT_SYNCED_WITH_LABEL,
        message: `Name is not synced with label`,
        userFriendlyMessage: msg`Field name is not synced with field label`,
        value: flatFieldMetadataToValidate.label,
      });
    }

    validationResult.errors.push(
      ...validateFlatFieldMetadataName({
        name: flatFieldMetadataToValidate.name,
        buildOptions,
      }),
      ...validateFlatFieldMetadataDisabledFieldPermissionActions(
        flatFieldMetadataToValidate,
      ),
      ...validateFlatFieldMetadataFormula({
        flatFieldMetadataToValidate,
        universalFlatObjectMetadataMaps: flatObjectMetadataMaps,
        universalFlatFieldMetadataMaps: finalFlatEntityMaps,
        pendingUniversalFlatFieldMetadataMaps:
          remainingFlatEntityMapsToValidate,
      }),
    );

    validationResult.errors.push(
      ...this.flatFieldMetadataTypeValidatorService.validateFlatFieldMetadataTypeSpecificities(
        {
          optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
            flatFieldMetadataMaps: optimisticFlatFieldMetadataMaps,
            flatObjectMetadataMaps,
          },
          flatEntityToValidate: flatFieldMetadataToValidate,
          buildOptions,
          workspaceId,
          remainingFlatEntityMapsToValidate,
          additionalCacheDataMaps,
        },
      ),
    );

    return validationResult;
  }
}
