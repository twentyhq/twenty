/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { isAnyFieldWrittenByRecordUpdate } from 'src/engine/permissions/internal/access-group/utils/is-any-field-written-by-record-update.util';

export const isRlsRuleRelationAffectedByUpdate = ({
  relationFieldMetadata,
  comparedFieldMetadataIds,
  updatedColumnNames,
  targetFlatObjectMetadata,
  flatFieldMetadataMaps,
}: {
  relationFieldMetadata: OrmFlatFieldMetadata;
  comparedFieldMetadataIds: string[];
  updatedColumnNames: string[];
  targetFlatObjectMetadata: FlatObjectMetadata;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
}): boolean =>
  isAnyFieldWrittenByRecordUpdate({
    updatedColumnNames,
    fieldMetadataIds: new Set(
      [
        ...comparedFieldMetadataIds,
        relationFieldMetadata.relationTargetFieldMetadataId,
      ].filter(isDefined),
    ),
    flatObjectMetadata: targetFlatObjectMetadata,
    flatFieldMetadataMaps,
  });
