import { isManyToOneFlatFieldMetadata } from 'src/database/commands/upgrade-version-command/2-66/utils/is-many-to-one-flat-field-metadata.util';
import { computeCompositeFieldColumnNames } from 'src/engine/metadata-modules/field-metadata/utils/compute-composite-field-column-names.util';
import { computeMorphOrRelationFieldJoinColumnName } from 'src/engine/metadata-modules/field-metadata/utils/compute-morph-or-relation-field-join-column-name.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';

export const getFlatFieldMetadataNameAndColumnNames = (
  flatFieldMetadata: FlatFieldMetadata,
): string[] => [
  flatFieldMetadata.name,
  ...(isManyToOneFlatFieldMetadata(flatFieldMetadata)
    ? [
        computeMorphOrRelationFieldJoinColumnName({
          name: flatFieldMetadata.name,
        }),
      ]
    : []),
  ...computeCompositeFieldColumnNames({
    name: flatFieldMetadata.name,
    type: flatFieldMetadata.type,
  }),
];
