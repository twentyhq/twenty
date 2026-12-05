import { isDefined } from 'twenty-shared/utils';

import { findManyFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import {
  buildFieldSelection,
  type FieldSelectionFlatFieldMetadata,
} from 'src/engine/api/common/common-select-fields/utils/build-field-selection.util';
import { getIsFlatFieldAJoinColumn } from 'src/engine/api/common/common-select-fields/utils/get-is-flat-field-a-join-column.util';
import { getIsFlatFieldAJunctionRelationField } from 'src/engine/api/common/common-select-fields/utils/get-is-flat-field-a-junction-relation-field';
import { getReadableRelationTargetFlatObjectMetadata } from 'src/engine/api/common/common-select-fields/utils/get-readable-relation-target-flat-object-metadata.util';
import { isRelationTargetExcludedFromSelection } from 'src/engine/api/common/common-select-fields/utils/is-relation-target-excluded-from-selection.util';
import { CommonSelectedFields } from 'src/engine/api/common/types/common-selected-fields-result.type';
import { MAX_SELECTION_DEPTH } from 'src/engine/api/common/common-select-fields/constants/max-selection-depth.constant';
import { SelectionDepth } from 'src/engine/api/common/common-select-fields/types/selection-depth.type';
import { FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

type RelationsSelectFlatObjectMetadata = Pick<
  FlatObjectMetadata,
  | 'id'
  | 'universalIdentifier'
  | 'applicationId'
  | 'workspaceId'
  | 'fieldIds'
  | 'nameSingular'
  | 'labelIdentifierFieldMetadataId'
  | 'imageIdentifierFieldMetadataId'
>;

type RelationsSelectFlatFieldMetadata = FieldSelectionFlatFieldMetadata &
  Pick<OrmFlatFieldMetadata, 'relationTargetObjectMetadataId'>;

export const buildRelationSelectionFromDepth = ({
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
  flatFields,
  unreadableFieldMetadataIds,
  readableObjectMetadataIds,
  depth,
  onlyUseLabelIdentifierFieldsInRelations = false,
  currentDepthLevelIsAJunctionTable = false,
  recurseIntoJunctionTableRelations = false,
}: {
  flatObjectMetadataMaps: FlatEntityMaps<RelationsSelectFlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<RelationsSelectFlatFieldMetadata>;
  flatFields: readonly RelationsSelectFlatFieldMetadata[];
  unreadableFieldMetadataIds: ReadonlySet<string>;
  readableObjectMetadataIds: ReadonlySet<string>;
  depth: SelectionDepth | undefined;
  onlyUseLabelIdentifierFieldsInRelations?: boolean;
  currentDepthLevelIsAJunctionTable?: boolean;
  recurseIntoJunctionTableRelations?: boolean;
}): CommonSelectedFields['relations'] => {
  if (!isDefined(depth) || depth === 0) {
    return {};
  }

  const relationsSelectFields: CommonSelectedFields['relations'] = {};

  for (const flatField of flatFields) {
    if (
      currentDepthLevelIsAJunctionTable &&
      !getIsFlatFieldAJunctionRelationField({ flatField })
    ) {
      continue;
    }

    const relationTargetObjectMetadata =
      getReadableRelationTargetFlatObjectMetadata({
        flatField,
        flatObjectMetadataMaps,
        unreadableFieldMetadataIds,
        readableObjectMetadataIds,
      });

    if (!isDefined(relationTargetObjectMetadata)) {
      continue;
    }

    if (isRelationTargetExcludedFromSelection(relationTargetObjectMetadata)) {
      continue;
    }

    const relationFlatFields = findManyFlatEntityByIdInFlatEntityMapsOrThrow({
      flatEntityIds: relationTargetObjectMetadata.fieldIds,
      flatEntityMaps: flatFieldMetadataMaps,
    });

    const relationFieldSelectFields = buildFieldSelection({
      unreadableFieldMetadataIds,
      flatObjectMetadata: relationTargetObjectMetadata,
      flatFields: relationFlatFields,
      onlyUseLabelIdentifierFieldsInRelations,
    });

    if (Object.keys(relationFieldSelectFields).length === 0) {
      continue;
    }

    const flatFieldIsJoinColumn = getIsFlatFieldAJoinColumn({ flatField });

    const isFirstDepthLevel =
      depth === MAX_SELECTION_DEPTH &&
      isDefined(flatField.relationTargetObjectMetadataId);

    const shouldRecurseIntoRelation =
      isFirstDepthLevel ||
      (flatFieldIsJoinColumn && recurseIntoJunctionTableRelations);

    const nextLevelIsAJunctionTable = flatFieldIsJoinColumn;

    const nestedRelations = buildRelationSelectionFromDepth({
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatFields: relationFlatFields,
      unreadableFieldMetadataIds,
      readableObjectMetadataIds,
      depth: shouldRecurseIntoRelation ? 1 : 0,
      onlyUseLabelIdentifierFieldsInRelations,
      currentDepthLevelIsAJunctionTable: nextLevelIsAJunctionTable,
      recurseIntoJunctionTableRelations,
    });

    relationsSelectFields[flatField.name] = {
      fieldName: flatField.name,
      selectedFields: {
        fields: relationFieldSelectFields,
        aggregates: [],
        relations: nestedRelations,
      },
    };
  }

  return relationsSelectFields;
};
