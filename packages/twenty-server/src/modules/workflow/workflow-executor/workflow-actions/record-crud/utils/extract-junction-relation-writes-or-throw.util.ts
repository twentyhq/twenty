import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { computeMorphOrRelationFieldJoinColumnName } from 'src/engine/metadata-modules/field-metadata/utils/compute-morph-or-relation-field-join-column-name.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-type.util';
import { getFlatFieldsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-flat-fields-for-flat-object-metadata.util';
import { type ObjectMetadataInfo } from 'src/modules/workflow/common/workspace-services/workflow-metadata-read.workspace-service';
import {
  WorkflowStepExecutorException,
  WorkflowStepExecutorExceptionCode,
} from 'src/modules/workflow/workflow-executor/exceptions/workflow-step-executor.exception';
import { filterValidFieldsInRecord } from 'src/modules/workflow/workflow-executor/utils/filter-valid-fields-in-record.util';
import { formatWorkflowRecordRelationFields } from 'src/modules/workflow/workflow-executor/utils/format-workflow-record-relation-fields.util';
import { type JunctionRelationWrite } from 'src/modules/workflow/workflow-executor/workflow-actions/record-crud/types/junction-relation-write.type';

type JunctionTarget = {
  junctionObjectMetadataInfo: ObjectMetadataInfo;
  sourceJoinColumnName: string;
};

const isJunctionRelationFlatField = (
  fieldMetadata: FlatFieldMetadata | undefined,
): fieldMetadata is FlatFieldMetadata<FieldMetadataType.RELATION> =>
  isDefined(fieldMetadata) &&
  isFlatFieldMetadataOfType(fieldMetadata, FieldMetadataType.RELATION) &&
  fieldMetadata.settings.relationType === RelationType.ONE_TO_MANY &&
  isDefined(fieldMetadata.settings.junctionTargetFieldId);

const findJunctionTargetOrThrow = ({
  fieldMetadata,
  objectMetadataInfo,
}: {
  fieldMetadata: FlatFieldMetadata<FieldMetadataType.RELATION>;
  objectMetadataInfo: ObjectMetadataInfo;
}): JunctionTarget => {
  const junctionFlatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: fieldMetadata.relationTargetObjectMetadataId,
    flatEntityMaps: objectMetadataInfo.flatObjectMetadataMaps,
  });

  const junctionSourceFlatFieldMetadata = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: fieldMetadata.relationTargetFieldMetadataId,
    flatEntityMaps: objectMetadataInfo.flatFieldMetadataMaps,
  });

  if (
    !isDefined(junctionFlatObjectMetadata) ||
    !isDefined(junctionSourceFlatFieldMetadata)
  ) {
    throw new WorkflowStepExecutorException(
      `Junction metadata of field "${fieldMetadata.name}" not found`,
      WorkflowStepExecutorExceptionCode.INTERNAL_ERROR,
    );
  }

  return {
    junctionObjectMetadataInfo: {
      ...objectMetadataInfo,
      flatObjectMetadata: junctionFlatObjectMetadata,
    },
    sourceJoinColumnName: computeMorphOrRelationFieldJoinColumnName({
      name: junctionSourceFlatFieldMetadata.name,
    }),
  };
};

const formatJunctionRecordOrThrow = ({
  fieldName,
  junctionRecordInput,
  junctionObjectMetadataInfo,
}: {
  fieldName: string;
  junctionRecordInput: unknown;
  junctionObjectMetadataInfo: ObjectMetadataInfo;
}): Record<string, unknown> => {
  const junctionRecord = isPlainObject(junctionRecordInput)
    ? filterValidFieldsInRecord(
        formatWorkflowRecordRelationFields(
          junctionRecordInput,
          junctionObjectMetadataInfo,
        ).formattedRecord,
        junctionObjectMetadataInfo.flatObjectMetadata,
        junctionObjectMetadataInfo.flatFieldMetadataMaps,
      )
    : {};

  if (!Object.values(junctionRecord).some(isDefined)) {
    throw new WorkflowStepExecutorException(
      `Each "${fieldName}" entry must link a record`,
      WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
    );
  }

  return junctionRecord;
};

type RecordListTarget = Record<string, unknown> & { id: unknown[] };

const isRecordListTargetEntry = (
  entry: [string, unknown],
): entry is [string, RecordListTarget] =>
  isPlainObject(entry[1]) && Array.isArray(entry[1].id);

// A target whose id resolved to a list (e.g. a Search Records output) links every item
const expandRecordListTarget = (junctionRecordInput: unknown): unknown[] => {
  if (!isPlainObject(junctionRecordInput)) {
    return [junctionRecordInput];
  }

  const listTargetEntry = Object.entries(junctionRecordInput).find(
    isRecordListTargetEntry,
  );

  if (!isDefined(listTargetEntry)) {
    return [junctionRecordInput];
  }

  const [targetFieldName, listTarget] = listTargetEntry;

  return listTarget.id.map((item) => ({
    ...junctionRecordInput,
    [targetFieldName]: {
      ...listTarget,
      id: isPlainObject(item) ? item.id : item,
    },
  }));
};

export const extractJunctionRelationWritesOrThrow = ({
  record,
  objectMetadataInfo,
  fieldNamesToWrite,
}: {
  record: Record<string, unknown>;
  objectMetadataInfo: ObjectMetadataInfo;
  fieldNamesToWrite?: string[];
}): {
  recordWithoutJunctionRelations: Record<string, unknown>;
  junctionRelationWrites: JunctionRelationWrite[];
} => {
  const flatFieldMetadataByName = new Map(
    getFlatFieldsFromFlatObjectMetadata(
      objectMetadataInfo.flatObjectMetadata,
      objectMetadataInfo.flatFieldMetadataMaps,
    ).map((fieldMetadata) => [fieldMetadata.name, fieldMetadata]),
  );

  const recordWithoutJunctionRelations: Record<string, unknown> = {};
  const junctionRelationWrites: JunctionRelationWrite[] = [];

  for (const [fieldName, value] of Object.entries(record)) {
    const fieldMetadata = flatFieldMetadataByName.get(fieldName);

    if (!isJunctionRelationFlatField(fieldMetadata)) {
      recordWithoutJunctionRelations[fieldName] = value;
      continue;
    }

    if (
      isDefined(fieldNamesToWrite) &&
      !fieldNamesToWrite.includes(fieldName)
    ) {
      continue;
    }

    if (!Array.isArray(value)) {
      throw new WorkflowStepExecutorException(
        `Field "${fieldName}" expects a list of records`,
        WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
      );
    }

    const junction = findJunctionTargetOrThrow({
      fieldMetadata,
      objectMetadataInfo,
    });

    junctionRelationWrites.push({
      fieldName,
      junctionObjectNameSingular:
        junction.junctionObjectMetadataInfo.flatObjectMetadata.nameSingular,
      sourceJoinColumnName: junction.sourceJoinColumnName,
      junctionRecords: value
        .flatMap(expandRecordListTarget)
        .map((junctionRecordInput) =>
          formatJunctionRecordOrThrow({
            fieldName,
            junctionRecordInput,
            junctionObjectMetadataInfo: junction.junctionObjectMetadataInfo,
          }),
        ),
    });
  }

  return { recordWithoutJunctionRelations, junctionRelationWrites };
};
