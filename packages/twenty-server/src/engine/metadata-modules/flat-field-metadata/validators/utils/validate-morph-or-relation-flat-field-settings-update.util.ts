import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { FieldMetadataExceptionCode } from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { type MorphOrRelationFieldMetadataType } from 'src/engine/metadata-modules/field-metadata/types/morph-or-relation-field-metadata-type.type';
import { type FlatFieldMetadataValidationError } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata-validation-error.type';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';

export const validateMorphOrRelationFlatFieldSettingsUpdate = ({
  universalSettings,
  isSettingsUpdated,
}: {
  universalSettings:
    | Partial<
        Pick<
          NonNullable<
            UniversalFlatFieldMetadata<MorphOrRelationFieldMetadataType>['universalSettings']
          >,
          'relationType'
        >
      >
    | null
    | undefined;
  isSettingsUpdated: boolean;
}): FlatFieldMetadataValidationError[] => {
  if (!isSettingsUpdated || isDefined(universalSettings?.relationType)) {
    return [];
  }

  return [
    {
      code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
      message: 'Relation settings must include relationType',
      userFriendlyMessage: msg`Relation settings must include the relation type`,
    },
  ];
};
