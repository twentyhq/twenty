import { FieldMetadataType, ViewFilterOperand } from 'twenty-shared/types';
import {
  getFieldWidgetRelationFilterPath,
  isCurrentRecordViewFilter,
  isDefined,
  isMorphRelationHead,
} from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-type.util';
import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';
import { findActiveFlatFieldMetadataById } from 'src/engine/metadata-modules/page-layout-widget/utils/find-active-flat-field-metadata-by-id.util';

export const isWidgetCurrentRecordFilter = ({
  filter,
  sourceField,
  nestedFieldMetadataId,
  viewObjectMetadataId,
  flatFieldMetadataMaps,
}: {
  filter: Pick<
    FlatViewFilter,
    | 'deletedAt'
    | 'viewFilterGroupId'
    | 'operand'
    | 'fieldMetadataId'
    | 'relationTargetFieldMetadataId'
    | 'value'
  >;
  sourceField: Pick<
    FlatFieldMetadata<FieldMetadataType.RELATION>,
    | 'relationTargetFieldMetadataId'
    | 'relationTargetObjectMetadataId'
    | 'settings'
  >;
  nestedFieldMetadataId?: string | null;
  viewObjectMetadataId: string;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}) => {
  if (
    !isDefined(sourceField.relationTargetFieldMetadataId) ||
    isDefined(filter.deletedAt) ||
    isDefined(filter.viewFilterGroupId) ||
    filter.operand !== ViewFilterOperand.IS ||
    !isCurrentRecordViewFilter({
      value: filter.value,
      isExclusiveSelectionRequired: true,
    })
  ) {
    return false;
  }

  const findField = (id: string | null | undefined) =>
    findActiveFlatFieldMetadataById(id, flatFieldMetadataMaps);
  let sourceInverseId = sourceField.relationTargetFieldMetadataId;
  let secondHopId =
    nestedFieldMetadataId ?? sourceField.settings.junctionTargetFieldId;

  // On a reverse junction the filter's first field owns the junction setting.
  if (
    !isDefined(secondHopId) &&
    isDefined(filter.relationTargetFieldMetadataId)
  ) {
    const owner = findField(filter.fieldMetadataId);
    if (
      !isDefined(owner) ||
      !isFlatFieldMetadataOfType(owner, FieldMetadataType.RELATION) ||
      !isDefined(owner.settings.junctionTargetFieldId)
    ) {
      return false;
    }

    const inverse = findField(sourceInverseId);
    if (
      owner.settings.junctionTargetFieldId !== sourceInverseId &&
      (!isDefined(inverse?.morphId) ||
        findField(owner.settings.junctionTargetFieldId)?.morphId !==
          inverse.morphId)
    ) {
      return false;
    }

    // Edit Layout can save the morph head while the relation points to a physical member.
    const filterSource = findField(filter.relationTargetFieldMetadataId);
    if (
      isDefined(filterSource) &&
      isMorphRelationHead(filterSource) &&
      filterSource.morphId === inverse?.morphId
    ) {
      sourceInverseId = filterSource.id;
    }
    secondHopId = owner.relationTargetFieldMetadataId;
  }

  const secondHop = findField(secondHopId);
  if (
    isDefined(secondHopId) &&
    (secondHop?.type !== FieldMetadataType.RELATION ||
      secondHop.objectMetadataId !== sourceField.relationTargetObjectMetadataId)
  ) {
    return false;
  }

  // Older views list the junction records directly through the source field.
  const usesDirectJunctionView =
    !isDefined(nestedFieldMetadataId) &&
    viewObjectMetadataId === sourceField.relationTargetObjectMetadataId &&
    !isDefined(filter.relationTargetFieldMetadataId);
  const path = getFieldWidgetRelationFilterPath({
    sourceField: {
      relationTargetObjectMetadataId:
        sourceField.relationTargetObjectMetadataId,
      relationTargetFieldMetadataId: sourceInverseId,
    },
    sourceRelationType: sourceField.settings.relationType,
    secondHop: usesDirectJunctionView ? null : secondHop,
  });

  return (
    viewObjectMetadataId === path.targetObjectMetadataId &&
    filter.fieldMetadataId === path.inverseFieldMetadataId &&
    filter.relationTargetFieldMetadataId === path.relationTargetFieldMetadataId
  );
};
