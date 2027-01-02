import { Injectable } from '@nestjs/common';

import { msg, t } from '@lingui/core/macro';
import { ALL_METADATA_NAME } from 'twenty-shared/metadata';
import { RelationType, compositeTypeDefinitions } from 'twenty-shared/types';
import {
  isDefined,
  isMorphRelationHead,
  isQueryTimeFormulaFieldMetadata,
} from 'twenty-shared/utils';

import { FlatEntityMapsExceptionCode } from 'src/engine/metadata-modules/flat-entity/exceptions/flat-entity-maps.exception';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { isCompositeUniversalFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-composite-flat-field-metadata.util';
import { isMorphOrRelationUniversalFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { IndexExceptionCode } from 'src/engine/metadata-modules/flat-index-metadata/exceptions/index-exception-code';
import { FailedFlatEntityValidation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getEmptyFlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/utils/get-flat-entity-validation-error.util';
import { UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';
import { CompositeFieldMetadataType } from 'src/engine/metadata-modules/field-metadata/types/composite-field-metadata-type.type';
import { isCompositeFieldDefaultValueCompatibleWithUniqueIndex } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/utils/is-composite-field-default-value-compatible-with-unique-index.util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { deleteUniversalFlatEntityFromUniversalFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/delete-universal-flat-entity-from-universal-flat-entity-maps-through-mutation-or-throw.util';
import { FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { validateFlatIndexIsEntitled } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-index-is-entitled.util';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';

@Injectable()
export class FlatIndexValidatorService {
  // Updates only go through validateIndexCreation: renames must keep indexes the plan no longer allows
  public validateCreation(
    args: UniversalFlatEntityValidationArgs<typeof ALL_METADATA_NAME.index>,
  ): FailedFlatEntityValidation<'index', 'create'> {
    const validationResult = this.validateIndexCreation(args);

    const entitlementError = validateFlatIndexIsEntitled({
      flatIndex: args.flatEntityToValidate,
      billingEntitlements: args.additionalCacheDataMaps.billingEntitlements,
      buildOptions: args.buildOptions,
    });

    if (isDefined(entitlementError)) {
      validationResult.errors.push(entitlementError);
    }

    return validationResult;
  }

  // An index is updated by dropping it and creating it again
  public validateUpdate(
    args: FlatEntityUpdateValidationArgs<typeof ALL_METADATA_NAME.index>,
  ): FailedFlatEntityValidation<'index', 'update'> {
    const {
      optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
      universalIdentifier,
      flatEntityUpdate,
    } = args;

    const flatEntity = findFlatEntityByUniversalIdentifier({
      universalIdentifier,
      flatEntityMaps:
        optimisticFlatEntityMapsAndRelatedFlatEntityMaps.flatIndexMaps,
    });

    if (!isDefined(flatEntity)) {
      return {
        metadataName: 'index',
        type: 'update',
        flatEntityMinimalInformation: { universalIdentifier },
        errors: [
          {
            code: FlatEntityMapsExceptionCode.ENTITY_NOT_FOUND,
            message: t`Index to delete not found`,
          },
        ],
      };
    }

    const deletionValidationResult = this.validateDeletion({
      ...args,
      flatEntityToValidate: flatEntity,
      remainingFlatEntityMapsToValidate: createEmptyFlatEntityMaps(),
    });

    if (deletionValidationResult.errors.length > 0) {
      return { ...deletionValidationResult, type: 'update' };
    }

    const flatIndexMapsWithoutUpdatedIndex = structuredClone(
      optimisticFlatEntityMapsAndRelatedFlatEntityMaps.flatIndexMaps,
    );

    deleteUniversalFlatEntityFromUniversalFlatEntityMapsThroughMutationOrThrow({
      universalIdentifierToDelete: universalIdentifier,
      universalFlatEntityMapsToMutate: flatIndexMapsWithoutUpdatedIndex,
    });

    return {
      ...this.validateIndexCreation({
        ...args,
        flatEntityToValidate: { ...flatEntity, ...flatEntityUpdate },
        optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
          ...optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
          flatIndexMaps: flatIndexMapsWithoutUpdatedIndex,
        },
        remainingFlatEntityMapsToValidate: createEmptyFlatEntityMaps(),
      }),
      type: 'update',
    };
  }

  public getAdditionalUpdateActionProperties({
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: { flatIndexMaps },
    universalIdentifier,
    flatEntityUpdate,
  }: FlatEntityUpdateValidationArgs<typeof ALL_METADATA_NAME.index>) {
    return {
      updatedUniversalFlatIndex: {
        ...findFlatEntityByUniversalIdentifierOrThrow({
          universalIdentifier,
          flatEntityMaps: flatIndexMaps,
        }),
        ...flatEntityUpdate,
      },
      update: {},
    };
  }

  public validateDeletion({
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatIndexMaps: optimisticFlatIndexMaps,
    },
    flatEntityToValidate: { universalIdentifier },
  }: UniversalFlatEntityValidationArgs<
    typeof ALL_METADATA_NAME.index
  >): FailedFlatEntityValidation<'index', 'delete'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier,
      },
      metadataName: 'index',
      type: 'delete',
    });

    const existingFlatIndexToDelete = findFlatEntityByUniversalIdentifier({
      universalIdentifier,
      flatEntityMaps: optimisticFlatIndexMaps,
    });

    if (!isDefined(existingFlatIndexToDelete)) {
      validationResult.errors.push({
        code: FlatEntityMapsExceptionCode.ENTITY_NOT_FOUND,
        message: t`Index to delete not found`,
      });
    }

    return validationResult;
  }

  private validateIndexCreation({
    flatEntityToValidate: flatIndexToValidate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatIndexMaps: optimisticFlatIndexMaps,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    },
  }: UniversalFlatEntityValidationArgs<
    typeof ALL_METADATA_NAME.index
  >): FailedFlatEntityValidation<'index', 'create'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier: flatIndexToValidate.universalIdentifier,
        name: flatIndexToValidate.name,
      },
      metadataName: 'index',
      type: 'create',
    });

    const existingFlatIndex = findFlatEntityByUniversalIdentifier({
      universalIdentifier: flatIndexToValidate.universalIdentifier,
      flatEntityMaps: optimisticFlatIndexMaps,
    });

    if (isDefined(existingFlatIndex)) {
      validationResult.errors.push({
        code: IndexExceptionCode.INDEX_ALREADY_EXISTS,
        message: t`Index with same universal identifier already exists`,
        userFriendlyMessage: msg`Index already exists`,
      });
    }

    const relatedObjectMetadata = findFlatEntityByUniversalIdentifier({
      universalIdentifier:
        flatIndexToValidate.objectMetadataUniversalIdentifier,
      flatEntityMaps: flatObjectMetadataMaps,
    });

    if (!isDefined(relatedObjectMetadata)) {
      validationResult.errors.push({
        code: IndexExceptionCode.INDEX_OBJECT_NOT_FOUND,
        message: t`Could not find index related object metadata`,
        userFriendlyMessage: msg`Index related object not found`,
      });
    }

    const allExistingFlatIndex = Object.values(
      optimisticFlatIndexMaps.byUniversalIdentifier,
    ).filter(isDefined);

    const existingFlatIndexOnName = allExistingFlatIndex.find(
      (flatIndexMetadata) =>
        flatIndexMetadata.name.toLocaleUpperCase() ===
        flatIndexToValidate.name.toLocaleUpperCase(),
    );

    if (isDefined(existingFlatIndexOnName)) {
      validationResult.errors.push({
        code: IndexExceptionCode.INDEX_ALREADY_EXISTS,
        message: t`Index with same name already exists`,
        userFriendlyMessage: msg`Index with same name already exists`,
      });
    }

    if (flatIndexToValidate.universalFlatIndexFieldMetadatas.length === 0) {
      validationResult.errors.push({
        code: IndexExceptionCode.INDEX_EMPTY_FIELDS,
        message: t`Index must have at least one field`,
        userFriendlyMessage: msg`An index must contain at least one field`,
      });
    } else {
      flatIndexToValidate.universalFlatIndexFieldMetadatas.forEach(
        (universalFlatIndexField) => {
          const relatedFlatField = findFlatEntityByUniversalIdentifier({
            universalIdentifier:
              universalFlatIndexField.fieldMetadataUniversalIdentifier,
            flatEntityMaps: flatFieldMetadataMaps,
          });

          if (!isDefined(relatedFlatField)) {
            validationResult.errors.push({
              code: IndexExceptionCode.INDEX_FIELD_NOT_FOUND,
              message: t`Could not find index field related field metadata`,
              userFriendlyMessage: msg`Field referenced in index does not exist`,
            });
          } else {
            if (
              relatedFlatField.objectMetadataUniversalIdentifier !==
              flatIndexToValidate.objectMetadataUniversalIdentifier
            ) {
              validationResult.errors.push({
                code: IndexExceptionCode.INDEX_FIELD_WRONG_OBJECT,
                message: t`Field does not belong to the indexed object`,
                userFriendlyMessage: msg`Field cannot be indexed as it belongs to a different object`,
              });
            }

            if (isMorphRelationHead(relatedFlatField)) {
              validationResult.errors.push({
                code: IndexExceptionCode.INDEX_FIELD_INVALID_REFERENCE,
                message:
                  'Cannot index a logical morph field without a physical column',
                userFriendlyMessage: msg`This field has no database column to index.`,
              });
            }

            if (isQueryTimeFormulaFieldMetadata(relatedFlatField)) {
              const fieldName = relatedFlatField.name;

              validationResult.errors.push({
                code: IndexExceptionCode.INDEX_FIELD_COMPUTED_ON_READ,
                message: t`Cannot index formula field ${fieldName}: it is computed on read, so it has no stored value`,
                userFriendlyMessage: msg`A formula computed on read cannot be indexed. Compute it on save or in the background first.`,
              });
            }

            if (flatIndexToValidate.isUnique) {
              const compositeType = isCompositeUniversalFlatFieldMetadata(
                relatedFlatField,
              )
                ? compositeTypeDefinitions.get(relatedFlatField.type)
                : undefined;

              const canUseDefaultValueInUniqueIndex = isDefined(compositeType)
                ? isCompositeFieldDefaultValueCompatibleWithUniqueIndex({
                    fieldType:
                      relatedFlatField.type as CompositeFieldMetadataType,
                    compositeProperties: compositeType.properties,
                    defaultValue: relatedFlatField.defaultValue,
                  })
                : !isDefined(relatedFlatField.defaultValue);

              if (
                !canUseDefaultValueInUniqueIndex &&
                relatedFlatField.isUnique
              ) {
                const fieldName = relatedFlatField.name;
                const fieldType = relatedFlatField.type;

                validationResult.errors.push({
                  code: IndexExceptionCode.INDEX_FIELD_INVALID_DEFAULT_VALUE,
                  message: t`Unique index cannot be created for field ${fieldName} of type ${fieldType}`,
                  userFriendlyMessage: msg`${fieldType} fields cannot have a default value.`,
                });
              }

              const isCompositeFieldWithNonIncludedUniqueConstraint =
                isCompositeUniversalFlatFieldMetadata(relatedFlatField) &&
                !compositeType?.properties.some(
                  (property) => property.isIncludedInUniqueConstraint,
                );

              // Only the MANY_TO_ONE side owns a join column Postgres can uniquely index
              const isUnindexableRelation =
                isMorphOrRelationUniversalFlatFieldMetadata(relatedFlatField) &&
                relatedFlatField.universalSettings?.relationType !==
                  RelationType.MANY_TO_ONE;

              if (
                isUnindexableRelation ||
                isCompositeFieldWithNonIncludedUniqueConstraint
              ) {
                const fieldType = relatedFlatField.type;
                const fieldName = relatedFlatField.name;

                validationResult.errors.push({
                  code: IndexExceptionCode.INDEX_FIELD_INVALID_TYPE_FOR_UNIQUE,
                  message: t`Unique index cannot be created for field ${fieldName} of type ${fieldType}`,
                  userFriendlyMessage: msg`${fieldType} fields cannot be unique.`,
                });
              }
            }
          }

          if (
            universalFlatIndexField.indexMetadataUniversalIdentifier !==
            flatIndexToValidate.universalIdentifier
          ) {
            validationResult.errors.push({
              code: IndexExceptionCode.INDEX_FIELD_INVALID_REFERENCE,
              message: t`Index field references incorrect index metadata`,
              userFriendlyMessage: msg`Index field has an invalid reference`,
            });
          }
        },
      );
    }

    return validationResult;
  }
}
