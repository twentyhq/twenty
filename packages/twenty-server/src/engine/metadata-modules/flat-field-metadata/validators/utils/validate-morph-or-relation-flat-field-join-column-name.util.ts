import { msg } from '@lingui/core/macro';
import { RelationType } from 'twenty-shared/types';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';

import { FieldMetadataExceptionCode } from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { type MorphOrRelationFieldMetadataType } from 'src/engine/metadata-modules/field-metadata/types/morph-or-relation-field-metadata-type.type';
import { type MetadataUniversalFlatEntityAndRelatedFlatEntityMapsForValidation } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity-and-related-flat-entity-maps-for-validation.type';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { type FlatFieldMetadataValidationError } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata-validation-error.type';
import { validateFlatFieldMetadataNameAvailability } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/validate-flat-field-metadata-name-availability.util';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';
import { type WorkspaceMigrationBuilderOptions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-builder-options.type';

export const validateMorphOrRelationFlatFieldJoinColumName = ({
  universalFlatFieldMetadata,
  optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
    flatFieldMetadataMaps,
    flatObjectMetadataMaps,
  },
  buildOptions,
}: {
  buildOptions: WorkspaceMigrationBuilderOptions;
  universalFlatFieldMetadata: UniversalFlatFieldMetadata<MorphOrRelationFieldMetadataType>;
  optimisticFlatEntityMapsAndRelatedFlatEntityMaps: MetadataUniversalFlatEntityAndRelatedFlatEntityMapsForValidation<'fieldMetadata'>;
}): FlatFieldMetadataValidationError[] => {
  const errors: FlatFieldMetadataValidationError[] = [];

  if (!isDefined(universalFlatFieldMetadata.universalSettings?.relationType)) {
    errors.push({
      code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
      message: `Relation field "${universalFlatFieldMetadata.name}" is missing relationType in universalSettings. Expected MANY_TO_ONE or ONE_TO_MANY.`,
    });

    return errors;
  }

  switch (universalFlatFieldMetadata.universalSettings.relationType) {
    case RelationType.MANY_TO_ONE: {
      if (
        !isDefined(universalFlatFieldMetadata.universalSettings.joinColumnName)
      ) {
        errors.push({
          code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
          message:
            'Many to one field metadata should carry the join column name in its settings',
        });

        return errors;
      }

      const universalFlatObjectMetadata = findFlatEntityByUniversalIdentifier({
        universalIdentifier:
          universalFlatFieldMetadata.objectMetadataUniversalIdentifier,
        flatEntityMaps: flatObjectMetadataMaps,
      });

      if (!isDefined(universalFlatObjectMetadata)) {
        errors.push({
          code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
          message: 'Could not find relation field parent flat object',
        });

        return errors;
      }

      if (
        universalFlatFieldMetadata.universalSettings.joinColumnName ===
        universalFlatFieldMetadata.name
      ) {
        errors.push({
          code: FieldMetadataExceptionCode.NOT_AVAILABLE,
          value: universalFlatFieldMetadata.name,
          message: `Join column name "${universalFlatFieldMetadata.name}" cannot be the name of its own field`,
          userFriendlyMessage: msg`Name "${universalFlatFieldMetadata.name}" is not available as it is already used by join column name`,
        });
      }

      errors.push(
        ...validateFlatFieldMetadataNameAvailability({
          name: universalFlatFieldMetadata.universalSettings.joinColumnName,
          universalFlatFieldMetadataMaps: flatFieldMetadataMaps,
          universalFlatObjectMetadata: {
            ...universalFlatObjectMetadata,
            fieldUniversalIdentifiers:
              universalFlatObjectMetadata.fieldUniversalIdentifiers.filter(
                (fieldUniversalIdentifier) =>
                  fieldUniversalIdentifier !==
                  universalFlatFieldMetadata.universalIdentifier,
              ),
          },
          buildOptions,
        }),
      );
      break;
    }
    case RelationType.ONE_TO_MANY: {
      if (
        isDefined(universalFlatFieldMetadata.universalSettings.joinColumnName)
      ) {
        errors.push({
          code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
          message:
            'One to many field metadata should not carry the join column name in its settings',
        });
      }
      break;
    }
    default: {
      assertUnreachable(
        universalFlatFieldMetadata.universalSettings.relationType,
      );
    }
  }

  return errors;
};
