import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import {
  computeRecordExportRelationLabel,
  isDefined,
  isMorphRelationHead,
  type RecordExportSelectedFieldFinder,
} from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { buildFieldMapsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/build-field-maps-from-flat-object-metadata.util';
import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

type RecordExportFieldFinderContext = {
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
  translateField: (field: FlatFieldMetadata) => FlatFieldMetadata;
};

export const buildRecordExportSelectedFieldFinder = ({
  flatObjectMetadata,
  ...context
}: RecordExportFieldFinderContext & {
  flatObjectMetadata: FlatObjectMetadata;
}): RecordExportSelectedFieldFinder => {
  const { flatObjectMetadataMaps, flatFieldMetadataMaps, translateField } =
    context;
  const { fieldIdByName, fieldIdByJoinColumnName } =
    buildFieldMapsFromFlatObjectMetadata(
      flatFieldMetadataMaps,
      flatObjectMetadata,
    );

  const findObject = (objectMetadataId: string | null | undefined) =>
    isDefined(objectMetadataId)
      ? findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: objectMetadataId,
          flatEntityMaps: flatObjectMetadataMaps,
        })
      : undefined;

  const morphHeadLabelByMorphId = new Map(
    findManyFlatEntityByIdInFlatEntityMaps({
      flatEntityIds: flatObjectMetadata.fieldIds,
      flatEntityMaps: flatFieldMetadataMaps,
    })
      .filter(isMorphRelationHead)
      .map((morphHead) => [morphHead.morphId, translateField(morphHead).label]),
  );

  // Each morph target is a field of its own, but headers use the morph field's label, as the app shows it
  const findRelationFieldLabel = (
    field: Pick<FlatFieldMetadata, 'type' | 'morphId' | 'label'>,
  ) =>
    (field.type === FieldMetadataType.MORPH_RELATION && isDefined(field.morphId)
      ? morphHeadLabelByMorphId.get(field.morphId)
      : undefined) ?? field.label;

  // A morph field has one join column per target, named after the target object
  const findMorphTargetLabelSingular = (
    field: Pick<FlatFieldMetadata, 'type' | 'relationTargetObjectMetadataId'>,
  ) =>
    field.type === FieldMetadataType.MORPH_RELATION
      ? findObject(field.relationTargetObjectMetadataId)?.labelSingular
      : undefined;

  const findActiveField = (fieldMetadataId: string | undefined) => {
    const field = isDefined(fieldMetadataId)
      ? findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: fieldMetadataId,
          flatEntityMaps: flatFieldMetadataMaps,
        })
      : undefined;

    return isDefined(field) && field.isActive
      ? translateField(field)
      : undefined;
  };

  return (gqlFieldName) => {
    const joinColumnField = findActiveField(
      fieldIdByJoinColumnName[gqlFieldName],
    );

    if (isDefined(joinColumnField)) {
      return {
        kind: 'joinColumn',
        relationFieldLabel: findRelationFieldLabel(joinColumnField),
        morphTargetLabelSingular: findMorphTargetLabelSingular(joinColumnField),
      };
    }

    const field = findActiveField(fieldIdByName[gqlFieldName]);

    if (!isDefined(field)) {
      return undefined;
    }

    if (!isMorphOrRelationFlatFieldMetadata(field)) {
      return {
        kind: 'field',
        name: field.name,
        label: field.label,
        type: field.type,
      };
    }

    const relationTargetObject = findObject(
      field.relationTargetObjectMetadataId,
    );

    if (
      field.settings.relationType !== RelationType.MANY_TO_ONE ||
      isMorphRelationHead(field) ||
      !isDefined(relationTargetObject)
    ) {
      return { kind: 'unsupported', label: field.label };
    }

    return {
      kind: 'manyToOneRelation',
      name: field.name,
      label: computeRecordExportRelationLabel({
        relationFieldLabel: findRelationFieldLabel(field),
        morphTargetLabelSingular: findMorphTargetLabelSingular(field),
      }),
      findTargetField: buildRecordExportSelectedFieldFinder({
        ...context,
        flatObjectMetadata: relationTargetObject,
      }),
    };
  };
};
