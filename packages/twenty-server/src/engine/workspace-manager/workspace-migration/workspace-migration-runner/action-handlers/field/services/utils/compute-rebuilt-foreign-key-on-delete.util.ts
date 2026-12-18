import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import { isDefined, isMorphRelationHead } from 'twenty-shared/utils';

import { isFieldMetadataSettingsOfType } from 'src/engine/metadata-modules/field-metadata/utils/is-field-metadata-settings-of-type.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { computeForeignKeyOnDelete } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/field/services/utils/compute-foreign-key-on-delete.util';

export const computeRebuiltForeignKeyOnDelete = ({
  flatFieldMetadata,
  updatedSettings,
}: {
  flatFieldMetadata: FlatFieldMetadata;
  updatedSettings: FlatFieldMetadata['settings'] | undefined;
}) => {
  if (
    !isDefined(updatedSettings) ||
    !isFieldMetadataSettingsOfType(
      updatedSettings,
      FieldMetadataType.RELATION,
    ) ||
    !isMorphOrRelationFlatFieldMetadata(flatFieldMetadata) ||
    isMorphRelationHead(flatFieldMetadata) ||
    flatFieldMetadata.settings?.relationType !== RelationType.MANY_TO_ONE ||
    updatedSettings.relationType !== RelationType.MANY_TO_ONE
  ) {
    return undefined;
  }

  const fromForeignKeyOnDelete = computeForeignKeyOnDelete({
    onDelete: flatFieldMetadata.settings?.onDelete,
  });
  const toForeignKeyOnDelete = computeForeignKeyOnDelete({
    onDelete: updatedSettings.onDelete,
  });

  return toForeignKeyOnDelete === fromForeignKeyOnDelete
    ? undefined
    : toForeignKeyOnDelete;
};
