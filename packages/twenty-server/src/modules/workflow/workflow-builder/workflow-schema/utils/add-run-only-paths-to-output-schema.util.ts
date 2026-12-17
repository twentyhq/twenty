import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined, isPlainObject } from 'twenty-shared/utils';
import {
  WORKFLOW_TRIGGER_PAYLOAD_KEY,
  WorkflowActionType,
} from 'twenty-shared/workflow';

import { computeMorphOrRelationFieldJoinColumnName } from 'src/engine/metadata-modules/field-metadata/utils/compute-morph-or-relation-field-join-column-name.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { getFlatFieldsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-flat-fields-for-flat-object-metadata.util';
import {
  type Leaf,
  type OutputSchema,
  type RecordOutputSchema,
} from 'src/modules/workflow/workflow-builder/workflow-schema/types/output-schema.type';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import {
  type WorkflowTrigger,
  WorkflowTriggerType,
} from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

type FlatMaps = {
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
};

const TYPES_RETURNING_RECORDS_WITHOUT_RELATIONS: string[] = [
  WorkflowActionType.CREATE_RECORD,
  WorkflowActionType.UPDATE_RECORD,
  WorkflowActionType.DELETE_RECORD,
  WorkflowActionType.UPSERT_RECORD,
  WorkflowActionType.PICK_RECORD,
  WorkflowActionType.FIND_RECORDS,
];

const DATABASE_EVENT_PATHS = [
  'eventId',
  'recordId',
  'userId',
  'userWorkspaceId',
  'workspaceMemberId',
  'actor',
];

const ACTIONS_WITH_BEFORE_AND_AFTER = [
  'updated',
  'upserted',
  'deleted',
  'restored',
];

const isRecordOutputSchema = (
  schema: OutputSchema,
): schema is RecordOutputSchema =>
  '_outputSchemaType' in schema && schema._outputSchemaType === 'RECORD';

const buildUndescribedLeaves = (paths: string[]): Record<string, Leaf> =>
  Object.fromEntries(
    paths.map((path) => [
      path,
      {
        isLeaf: true,
        type: FieldMetadataType.RAW_JSON,
        label: path,
        value: null,
      },
    ]),
  );

const addMissingKeys = (target: object, additions: object): object => ({
  ...target,
  ...additions,
  ...target,
});

const getRecordFieldNames = ({
  schema,
  areRelationsLoaded,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: FlatMaps & {
  schema: RecordOutputSchema;
  areRelationsLoaded: boolean;
}): string[] => {
  const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: schema.object.objectMetadataId,
    flatEntityMaps: flatObjectMetadataMaps,
  });

  if (!isDefined(flatObjectMetadata)) {
    return [];
  }

  return getFlatFieldsFromFlatObjectMetadata(
    flatObjectMetadata,
    flatFieldMetadataMaps,
  ).flatMap((field) =>
    isMorphOrRelationFlatFieldMetadata(field)
      ? [
          computeMorphOrRelationFieldJoinColumnName({ name: field.name }),
          ...(areRelationsLoaded ? [field.name] : []),
        ]
      : [field.name],
  );
};

const addUnlistedRecordFields = ({
  schema,
  ...options
}: FlatMaps & {
  schema: OutputSchema;
  areRelationsLoaded: boolean;
}): object => {
  if (isRecordOutputSchema(schema)) {
    const pathPrefix = schema.object.fieldIdName.replace(/id$/, '');

    return {
      ...schema,
      fields: addMissingKeys(
        schema.fields,
        buildUndescribedLeaves(
          getRecordFieldNames({ schema, ...options }).map(
            (fieldName) => `${pathPrefix}${fieldName}`,
          ),
        ),
      ),
    };
  }

  return Object.fromEntries(
    Object.entries(schema).map(([key, field]) => [
      key,
      field.isLeaf
        ? field
        : {
            ...field,
            value: addUnlistedRecordFields({ schema: field.value, ...options }),
          },
    ]),
  );
};

const addDatabaseEventPaths = ({
  schema,
  eventName,
}: {
  schema: object;
  eventName: string;
}): object => {
  if (!('fields' in schema) || !isPlainObject(schema.fields)) {
    return schema;
  }

  const [, action] = eventName.split('.');

  const beforeAndAfterPaths = ACTIONS_WITH_BEFORE_AND_AFTER.includes(action)
    ? {
        ...Object.fromEntries(
          Object.entries(schema.fields).map(([path, field]) => [
            path.startsWith('properties.after.')
              ? path.replace('properties.after.', 'properties.before.')
              : path.replace('properties.before.', 'properties.after.'),
            field,
          ]),
        ),
        ...buildUndescribedLeaves([
          'properties.diff',
          'properties.updatedFields',
        ]),
      }
    : {};

  return {
    ...schema,
    fields: addMissingKeys(schema.fields, {
      ...beforeAndAfterPaths,
      ...buildUndescribedLeaves(DATABASE_EVENT_PATHS),
    }),
  };
};

const addUnwrappedPayloadPaths = (schema: object): object => {
  const payload =
    WORKFLOW_TRIGGER_PAYLOAD_KEY in schema
      ? schema[WORKFLOW_TRIGGER_PAYLOAD_KEY]
      : undefined;

  if (!isPlainObject(payload) || !isPlainObject(payload.value)) {
    return schema;
  }

  return addMissingKeys(
    schema,
    isPlainObject(payload.value.fields) ? payload.value.fields : payload.value,
  );
};

export const addRunOnlyPathsToOutputSchema = ({
  step,
  outputSchema,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: FlatMaps & {
  step: WorkflowTrigger | WorkflowAction;
  outputSchema: OutputSchema;
}): object => {
  const schema = addUnlistedRecordFields({
    schema: outputSchema,
    areRelationsLoaded: !TYPES_RETURNING_RECORDS_WITHOUT_RELATIONS.includes(
      step.type,
    ),
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
  });

  switch (step.type) {
    case WorkflowTriggerType.DATABASE_EVENT:
      return addDatabaseEventPaths({
        schema,
        eventName: step.settings.eventName,
      });
    case WorkflowTriggerType.MANUAL:
      return addUnwrappedPayloadPaths(schema);
    default:
      return schema;
  }
};
