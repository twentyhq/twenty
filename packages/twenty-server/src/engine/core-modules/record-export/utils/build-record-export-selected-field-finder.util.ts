import { doNotTranslate } from 'twenty-shared/i18n';
import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import {
  isDefined,
  isMorphRelationHead,
  type RecordExportSelectedFieldFinder,
} from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { buildFieldMapsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/build-field-maps-from-flat-object-metadata.util';
import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

type RecordExportFieldFinderContext = {
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
  translateField: (field: FlatFieldMetadata) => FlatFieldMetadata;
};

const computeRelationLabel = ({
  field,
  flatObjectMetadataMaps,
}: {
  field: FlatFieldMetadata;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
}): string => {
  if (field.type !== FieldMetadataType.MORPH_RELATION) {
    return field.label;
  }

  // A morph field exports one column per target, named after the target object
  const targetObject = isDefined(field.relationTargetObjectMetadataId)
    ? findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: field.relationTargetObjectMetadataId,
        flatEntityMaps: flatObjectMetadataMaps,
      })
    : undefined;

  return isDefined(targetObject)
    ? `${field.label} / ${targetObject.labelSingular}`
    : field.label;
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
        label: `${computeRelationLabel({ field: joinColumnField, flatObjectMetadataMaps })} ${doNotTranslate('Id')}`,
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

    const relationTargetObject = isDefined(field.relationTargetObjectMetadataId)
      ? findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: field.relationTargetObjectMetadataId,
          flatEntityMaps: flatObjectMetadataMaps,
        })
      : undefined;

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
      label: computeRelationLabel({ field, flatObjectMetadataMaps }),
      findTargetField: buildRecordExportSelectedFieldFinder({
        ...context,
        flatObjectMetadata: relationTargetObject,
      }),
    };
  };
};
