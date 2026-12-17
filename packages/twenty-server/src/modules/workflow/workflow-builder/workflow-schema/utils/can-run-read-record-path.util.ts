import { isDefined } from 'twenty-shared/utils';
import { resolveVariablePathInOutputSchema } from 'twenty-shared/workflow';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { buildFieldMapsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/build-field-maps-from-flat-object-metadata.util';
import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { type ObjectMetadataInfo } from 'src/modules/workflow/common/workspace-services/workflow-metadata-read.workspace-service';
import { generateFakeObjectRecord } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/generate-fake-object-record';
import { shouldGenerateFieldFakeValue } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/should-generate-field-fake-value';

export type WorkflowDataModel = Pick<
  ObjectMetadataInfo,
  'flatObjectMetadataMaps' | 'flatFieldMetadataMaps'
> & { objectIdByNameSingular: Record<string, string> };

export const canRunReadRecordPath = ({
  objectName,
  recordPath,
  areRelationsLoaded,
  dataModel: {
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
    objectIdByNameSingular,
  },
}: {
  objectName: string;
  recordPath: string[];
  areRelationsLoaded: boolean;
  dataModel: WorkflowDataModel;
}): boolean => {
  const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: objectIdByNameSingular[objectName],
    flatEntityMaps: flatObjectMetadataMaps,
  });

  if (!isDefined(flatObjectMetadata)) {
    return false;
  }

  const [fieldName] = recordPath;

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

  return isMorphOrRelationFlatFieldMetadata(field)
    ? areRelationsLoaded
    : !shouldGenerateFieldFakeValue(field);
};
