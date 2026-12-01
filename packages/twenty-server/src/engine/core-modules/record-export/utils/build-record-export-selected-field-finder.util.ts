import { TOTAL_COUNT_GQL_FIELD_NAME } from 'twenty-shared/constants';
import {
  AggregateOperations,
  FieldMetadataType,
  RelationType,
} from 'twenty-shared/types';
import {
  computeRecordExportRelationLabel,
  isDefined,
  isMorphRelationHead,
  type RecordExportAggregate,
  type RecordExportSelectedFieldFinder,
} from 'twenty-shared/utils';

import { getAvailableAggregationsFromObjectFields } from 'src/engine/api/graphql/workspace-schema-builder/utils/get-available-aggregations-from-object-fields.util';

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
  labelAggregate: (aggregate: {
    aggregateOperation: AggregateOperations;
    aggregateFieldLabel?: string;
  }) => string;
};

export const buildRecordExportSelectedFieldFinder = ({
  flatObjectMetadata,
  ...context
}: RecordExportFieldFinderContext & {
  flatObjectMetadata: FlatObjectMetadata;
}): RecordExportSelectedFieldFinder => {
  const {
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
    translateField,
    labelAggregate,
  } = context;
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

  const buildAggregateFinder = (
    relationTargetObject: FlatObjectMetadata,
  ): ((aggregateGqlFieldName: string) => RecordExportAggregate | undefined) => {
    const activeTargetFields = findManyFlatEntityByIdInFlatEntityMaps({
      flatEntityIds: relationTargetObject.fieldIds,
      flatEntityMaps: flatFieldMetadataMaps,
    })
      .filter((targetField) => targetField.isActive)
      .map(translateField);
    const aggregationByGqlFieldName = new Map(
      Object.entries(
        getAvailableAggregationsFromObjectFields(activeTargetFields),
      ),
    );

    return (aggregateGqlFieldName) => {
      if (aggregateGqlFieldName === TOTAL_COUNT_GQL_FIELD_NAME) {
        return {
          aggregateOperation: AggregateOperations.COUNT,
          label: labelAggregate({
            aggregateOperation: AggregateOperations.COUNT,
          }),
          type: FieldMetadataType.NUMBER,
        };
      }

      const aggregation = aggregationByGqlFieldName.get(aggregateGqlFieldName);
      const aggregatedField = activeTargetFields.find(
        ({ name }) => name === aggregation?.fromField,
      );

      if (!isDefined(aggregation) || !isDefined(aggregatedField)) {
        return undefined;
      }

      return {
        aggregateOperation: aggregation.aggregateOperation,
        label: labelAggregate({
          aggregateOperation: aggregation.aggregateOperation,
          aggregateFieldLabel: aggregatedField.label,
        }),
        type: aggregation.fromFieldType,
      };
    };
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

    if (isMorphRelationHead(field) || !isDefined(relationTargetObject)) {
      return { kind: 'unsupported', label: field.label };
    }

    const relationLabel = computeRecordExportRelationLabel({
      relationFieldLabel: findRelationFieldLabel(field),
      morphTargetLabelSingular: findMorphTargetLabelSingular(field),
    });

    if (field.settings.relationType === RelationType.ONE_TO_MANY) {
      return {
        kind: 'oneToManyRelation',
        name: field.name,
        label: relationLabel,
        findTargetField: buildRecordExportSelectedFieldFinder({
          ...context,
          flatObjectMetadata: relationTargetObject,
        }),
        findAggregate: buildAggregateFinder(relationTargetObject),
      };
    }

    if (field.settings.relationType !== RelationType.MANY_TO_ONE) {
      return { kind: 'unsupported', label: field.label };
    }

    return {
      kind: 'manyToOneRelation',
      name: field.name,
      label: relationLabel,
      findTargetField: buildRecordExportSelectedFieldFinder({
        ...context,
        flatObjectMetadata: relationTargetObject,
      }),
    };
  };
};
