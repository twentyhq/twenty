import { FieldMetadataType } from 'twenty-shared/types';
import {
  type JunctionField,
  type JunctionObject,
  getFieldWidgetRelationFilterPath,
  getFieldWidgetRelationTraversal,
  isDefined,
} from 'twenty-shared/utils';

import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { isFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-type.util';
import { isMorphRelationTargetFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-relation-target-flat-field-metadata.util';
import { resolveRelationFromFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/resolve-relation-from-flat-field-metadata.util';
import { resolveMorphRelationsFromFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/resolve-morph-relations-from-flat-field-metadata.util';
import { findActiveFlatFieldMetadataById } from 'src/engine/metadata-modules/page-layout-widget/utils/find-active-flat-field-metadata-by-id.util';

export const getFlatFieldWidgetRelationTraversal = ({
  source,
  nestedFieldMetadataId,
  ...maps
}: {
  source: FlatFieldMetadata<FieldMetadataType.RELATION>;
  nestedFieldMetadataId?: string | null;
} & Pick<
  AllFlatEntityMaps,
  'flatFieldMetadataMaps' | 'flatObjectMetadataMaps'
>) => {
  const findField = (id?: string | null) =>
    findActiveFlatFieldMetadataById(id, maps.flatFieldMetadataMaps);
  const inverse = findField(source.relationTargetFieldMetadataId);
  if (
    !isDefined(inverse) ||
    inverse.objectMetadataId !== source.relationTargetObjectMetadataId
  ) {
    return getFieldWidgetRelationFilterPath({});
  }
  const nested = findField(nestedFieldMetadataId);
  if (
    isDefined(nestedFieldMetadataId) &&
    (!isDefined(nested) ||
      nested.type !== FieldMetadataType.RELATION ||
      nested.objectMetadataId !== source.relationTargetObjectMetadataId)
  ) {
    return getFieldWidgetRelationFilterPath({});
  }
  const toJunctionField = (field: FlatFieldMetadata): JunctionField => ({
    id: field.id,
    type: field.type,
    settings: field.settings,
    relation: isFlatFieldMetadataOfType(field, FieldMetadataType.RELATION)
      ? resolveRelationFromFlatFieldMetadata({
          sourceFlatFieldMetadata: field,
          ...maps,
        })
      : undefined,
    morphRelations: isFlatFieldMetadataOfType(
      field,
      FieldMetadataType.MORPH_RELATION,
    )
      ? resolveMorphRelationsFromFlatFieldMetadata({
          morphFlatFieldMetadata: field,
          ...maps,
        })
      : undefined,
  });
  const objects = new Map<string, JunctionObject>();
  return getFieldWidgetRelationTraversal({
    sourceFieldMetadataItem: toJunctionField(source),
    nestedRelationFieldMetadataItem: isDefined(nested)
      ? toJunctionField(nested)
      : undefined,
    findObject: (objectId) => {
      const cached = objects.get(objectId);
      if (isDefined(cached)) {
        return cached;
      }
      const object = findFlatEntityByIdInFlatEntityMaps({
        flatEntityMaps: maps.flatObjectMetadataMaps,
        flatEntityId: objectId,
      });
      if (!isDefined(object)) {
        return undefined;
      }
      const fields = object.fieldIds
        .map(findField)
        .filter(isDefined)
        .filter((field) => !isMorphRelationTargetFlatFieldMetadata(field))
        .map(toJunctionField);
      const item = {
        id: object.id,
        labelIdentifierFieldMetadataId: object.labelIdentifierFieldMetadataId,
        fields,
      };
      objects.set(objectId, item);
      return item;
    },
  });
};
