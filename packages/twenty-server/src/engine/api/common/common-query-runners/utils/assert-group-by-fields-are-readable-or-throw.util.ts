import { isDefined } from 'twenty-shared/utils';

import { assertFieldIsReadableOrThrow } from 'src/engine/api/common/common-query-parsers/utils/assert-field-is-readable-or-throw.util';
import { type GroupByField } from 'src/engine/api/common/common-query-runners/types/group-by-field.type';
import { isGroupByRelationField } from 'src/engine/api/common/common-query-runners/utils/is-group-by-relation-field.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type RecordReadRestrictions } from 'src/engine/permissions/types/record-read-restrictions.type';

export const assertGroupByFieldsAreReadableOrThrow = ({
  groupByFields,
  recordReadRestrictions,
  flatObjectMetadata,
  flatObjectMetadataMaps,
}: {
  groupByFields: GroupByField[];
  recordReadRestrictions: RecordReadRestrictions | undefined;
  flatObjectMetadata: FlatObjectMetadata;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
}): void => {
  for (const groupByField of groupByFields) {
    assertFieldIsReadableOrThrow({
      recordReadRestrictions,
      flatObjectMetadata,
      flatFieldMetadata: groupByField.fieldMetadata,
    });

    if (!isGroupByRelationField(groupByField)) {
      continue;
    }

    const targetObjectMetadataId =
      groupByField.fieldMetadata.relationTargetObjectMetadataId;
    const targetFlatObjectMetadata = isDefined(targetObjectMetadataId)
      ? findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: targetObjectMetadataId,
          flatEntityMaps: flatObjectMetadataMaps,
        })
      : undefined;

    if (!isDefined(targetFlatObjectMetadata)) {
      continue;
    }

    assertFieldIsReadableOrThrow({
      recordReadRestrictions,
      flatObjectMetadata: targetFlatObjectMetadata,
      flatFieldMetadata: groupByField.nestedFieldMetadata,
    });
  }
};
