import { isDefined } from 'twenty-shared/utils';
import { resolveVariablePathInOutputSchema } from 'twenty-shared/workflow';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { buildFieldMapsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/build-field-maps-from-flat-object-metadata.util';
import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { generateFakeObjectRecord } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/generate-fake-object-record';
import { shouldGenerateFieldFakeValue } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/should-generate-field-fake-value';
import { type WorkflowValidationContext } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-validation-context.type';

export type WorkflowDataModel = Omit<WorkflowValidationContext, 'application'>;

const canRunReadObjectRecordPath = ({
  flatObjectMetadata,
  recordPath,
  areRelationsLoaded,
  dataModel,
}: {
  flatObjectMetadata: FlatObjectMetadata;
  recordPath: string[];
  areRelationsLoaded: boolean;
  dataModel: WorkflowDataModel;
}): boolean => {
  const { flatObjectMetadataMaps, flatFieldMetadataMaps } = dataModel;
  const [fieldName, ...relatedRecordPath] = recordPath;

  if (!isDefined(fieldName)) {
    return true;
  }

  const isOfferedByPicker = resolveVariablePathInOutputSchema({
    schema: generateFakeObjectRecord({
      objectMetadataInfo: {
        flatObjectMetadata,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
      },
    }),
    propertyPath: recordPath,
  }).found;

  if (isOfferedByPicker) {
    return true;
  }

  const { fieldIdByName, fieldIdByJoinColumnName } =
    buildFieldMapsFromFlatObjectMetadata(
      flatFieldMetadataMaps,
      flatObjectMetadata,
    );

  if (isDefined(fieldIdByJoinColumnName[fieldName])) {
    return recordPath.length === 1;
  }

  const field = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: fieldIdByName[fieldName],
    flatEntityMaps: flatFieldMetadataMaps,
  });

  if (!isDefined(field)) {
    return false;
  }

  if (!isMorphOrRelationFlatFieldMetadata(field)) {
    return !shouldGenerateFieldFakeValue(field);
  }

  const isLoadedRelation =
    areRelationsLoaded &&
    Object.values(fieldIdByJoinColumnName).includes(field.id);

  const relatedFlatObjectMetadata = isLoadedRelation
    ? findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: field.relationTargetObjectMetadataId,
        flatEntityMaps: flatObjectMetadataMaps,
      })
    : undefined;

  return (
    isDefined(relatedFlatObjectMetadata) &&
    canRunReadObjectRecordPath({
      flatObjectMetadata: relatedFlatObjectMetadata,
      recordPath: relatedRecordPath,
      areRelationsLoaded: false,
      dataModel,
    })
  );
};

export const canRunReadRecordPath = ({
  objectName,
  recordPath,
  areRelationsLoaded,
  dataModel,
}: {
  objectName: string;
  recordPath: string[];
  areRelationsLoaded: boolean;
  dataModel: WorkflowDataModel;
}): boolean => {
  const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: dataModel.objectIdByNameSingular[objectName],
    flatEntityMaps: dataModel.flatObjectMetadataMaps,
  });

  return (
    isDefined(flatObjectMetadata) &&
    canRunReadObjectRecordPath({
      flatObjectMetadata,
      recordPath,
      areRelationsLoaded,
      dataModel,
    })
  );
};
