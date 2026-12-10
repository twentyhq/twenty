/* @license Enterprise */

import { type RowLevelPermissionPredicate } from 'twenty-shared/types';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { FIELD_METADATA_TYPES_WITH_COLUMNS_WRITTEN_BY_RECORD_UPDATES } from 'src/engine/permissions/internal/access-group/constants/field-metadata-types-with-columns-written-by-record-updates.constant';
import { ROW_LEVEL_PERMISSION_PREDICATE_OPERANDS_DEPENDING_ONLY_ON_COLUMN_VALUES } from 'src/engine/permissions/internal/access-group/constants/row-level-permission-predicate-operands-depending-only-on-column-values.constant';

export const isRowLevelPermissionPredicateDependingOnlyOnColumnsWrittenByRecordUpdates =
  ({
    rowLevelPermissionPredicate: {
      operand,
      fieldMetadataId,
      relationFieldMetadataId,
    },
    objectMetadataId,
    flatFieldMetadataMaps,
  }: {
    rowLevelPermissionPredicate: Pick<
      RowLevelPermissionPredicate,
      'operand' | 'fieldMetadataId' | 'relationFieldMetadataId'
    >;
    objectMetadataId: string;
    flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
  }): boolean => {
    const flatFieldMetadataReadOnObject = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: relationFieldMetadataId ?? fieldMetadataId,
      flatEntityMaps: flatFieldMetadataMaps,
    });

    return (
      ROW_LEVEL_PERMISSION_PREDICATE_OPERANDS_DEPENDING_ONLY_ON_COLUMN_VALUES.includes(
        operand,
      ) &&
      flatFieldMetadataReadOnObject?.objectMetadataId === objectMetadataId &&
      FIELD_METADATA_TYPES_WITH_COLUMNS_WRITTEN_BY_RECORD_UPDATES.includes(
        flatFieldMetadataReadOnObject.type,
      )
    );
  };
