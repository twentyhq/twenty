import { msg } from '@lingui/core/macro';
import { RelationOnDeleteAction, RelationType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { FieldMetadataExceptionCode } from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { type MorphOrRelationFieldMetadataType } from 'src/engine/metadata-modules/field-metadata/types/morph-or-relation-field-metadata-type.type';
import { type MetadataUniversalFlatEntityAndRelatedFlatEntityMapsForValidation } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity-and-related-flat-entity-maps-for-validation.type';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { type FlatFieldMetadataValidationError } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata-validation-error.type';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';
import { type WorkspaceMigrationBuilderOptions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-builder-options.type';

type CrossApplicationRelationFieldMetadata = Pick<
  UniversalFlatFieldMetadata<MorphOrRelationFieldMetadataType>,
  | 'applicationUniversalIdentifier'
  | 'objectMetadataUniversalIdentifier'
  | 'universalSettings'
>;

const isCascading = ({
  relationType,
  onDelete,
}: {
  relationType?: RelationType;
  onDelete?: RelationOnDeleteAction;
}) =>
  relationType === RelationType.MANY_TO_ONE &&
  (!isDefined(onDelete) || onDelete === RelationOnDeleteAction.CASCADE);

export const validateCrossApplicationRelationOnDelete = ({
  universalFlatFieldMetadata,
  existingUniversalFlatFieldMetadata,
  flatObjectMetadataMaps,
  buildOptions,
}: {
  universalFlatFieldMetadata: CrossApplicationRelationFieldMetadata;
  existingUniversalFlatFieldMetadata?: CrossApplicationRelationFieldMetadata;
  flatObjectMetadataMaps: MetadataUniversalFlatEntityAndRelatedFlatEntityMapsForValidation<'fieldMetadata'>['flatObjectMetadataMaps'];
  buildOptions: Pick<WorkspaceMigrationBuilderOptions, 'isSystemBuild'>;
}): FlatFieldMetadataValidationError[] => {
  if (buildOptions.isSystemBuild) {
    return [];
  }

  const flatObjectMetadata = findFlatEntityByUniversalIdentifier({
    universalIdentifier:
      universalFlatFieldMetadata.objectMetadataUniversalIdentifier,
    flatEntityMaps: flatObjectMetadataMaps,
  });

  if (
    !isDefined(flatObjectMetadata) ||
    flatObjectMetadata.applicationUniversalIdentifier ===
      universalFlatFieldMetadata.applicationUniversalIdentifier
  ) {
    return [];
  }

  const existingSettings =
    existingUniversalFlatFieldMetadata?.universalSettings;
  const settings = universalFlatFieldMetadata.universalSettings;

  const wasAlreadyCascading =
    isDefined(existingSettings) && isCascading(existingSettings);

  const willCascade = isCascading({
    relationType: settings?.relationType ?? existingSettings?.relationType,
    onDelete: settings?.onDelete,
  });

  if (wasAlreadyCascading || !willCascade) {
    return [];
  }

  return [
    {
      code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
      message:
        'A relation on an object owned by another application cannot cascade on delete, set onDelete to SET_NULL or RESTRICT',
      userFriendlyMessage: msg`A relation on an object owned by another application cannot cascade on delete`,
    },
  ];
};
