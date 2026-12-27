import { isNonEmptyString } from '@sniptt/guards';
import {
  FieldMetadataType,
  RelationType,
  type ExpressionCompilationResult,
  type ExpressionFieldDescriptor,
  type StoredExpressionTree,
  type ValidationRuleEvaluationResult,
} from 'twenty-shared/types';
import { EXPRESSION_EVENT_VARIABLE_NAME } from 'twenty-shared/constants';
import { parseStoredExpressionTree } from 'twenty-shared/expression';
import {
  compileValidationRuleExpression,
  compileValidationRuleExpressionNode,
  computeRelationGqlFieldJoinColumnName,
  createValidationRuleEvaluator,
  createValidationRuleExpressionNodeEvaluator,
  getExpressionPreviousValueFieldPath,
  getValidationRuleRecordsFromDatabaseEvent,
  isDefined,
} from 'twenty-shared/utils';

import type { ObjectRecordEvent } from 'twenty-shared/database-events';

import { DATABASE_EVENT_TRIGGER_CONDITION_COMPILE_OPTIONS } from 'src/engine/workspace-event-emitter/constants/database-event-trigger-condition-compile-options.constant';
import { type DatabaseEventConditionRelation } from 'src/engine/workspace-event-emitter/types/database-event-condition-relation.type';
import { type FindDatabaseEventRelatedRecords } from 'src/engine/workspace-event-emitter/types/find-database-event-related-records.type';
import { filterEventsByUpdatedFields } from 'src/engine/workspace-event-emitter/utils/filter-events-by-updated-fields.util';
import {
  loadDatabaseEventConditionRelatedRecords,
  toApiShapedDatabaseEventRecord,
} from 'src/engine/workspace-event-emitter/utils/load-database-event-condition-related-records.util';
import { parseEventNameOrThrow } from 'src/engine/workspace-event-emitter/utils/parse-event-name';

type ConditionRecord = Record<string, unknown>;

type ConditionReads = {
  eventFieldNames: string[];
  previousFieldNames: string[];
  relations: DatabaseEventConditionRelation[];
  previousRelations: DatabaseEventConditionRelation[];
};

const toConditionRelations = ({
  paths,
  fields,
}: {
  paths: string[];
  fields: ExpressionFieldDescriptor[];
}): DatabaseEventConditionRelation[] => {
  const rootPaths = paths.filter((path) => !path.includes('.'));

  return fields
    .filter(
      (field) =>
        field.type === FieldMetadataType.RELATION &&
        field.relationType === RelationType.MANY_TO_ONE &&
        rootPaths.includes(field.name),
    )
    .map((field) => ({
      fieldName: field.name,
      joinColumnName: computeRelationGqlFieldJoinColumnName({
        name: field.name,
      }),
      targetFieldNames: paths
        .filter((path) => path.startsWith(`${field.name}.`))
        .map((path) => path.slice(field.name.length + 1)),
    }));
};

// A relation is on the event as its join column, so that column is the field the event must carry
const toEventFieldNames = ({
  paths,
  relations,
}: {
  paths: string[];
  relations: DatabaseEventConditionRelation[];
}): string[] => {
  const relationFieldNames = relations.map(({ fieldName }) => fieldName);

  return [
    ...paths.filter(
      (path) => !path.includes('.') && !relationFieldNames.includes(path),
    ),
    ...relations.map(({ joinColumnName }) => joinColumnName),
  ];
};

const toConditionReads = ({
  boundPaths,
  fields,
}: {
  boundPaths: string[];
  fields: ExpressionFieldDescriptor[];
}): ConditionReads => {
  const previousPaths = boundPaths
    .map(getExpressionPreviousValueFieldPath)
    .filter(isDefined);
  const relations = toConditionRelations({ paths: boundPaths, fields });
  const previousRelations = toConditionRelations({
    paths: previousPaths,
    fields,
  });

  return {
    eventFieldNames: toEventFieldNames({ paths: boundPaths, relations }),
    previousFieldNames: toEventFieldNames({
      paths: previousPaths,
      relations: previousRelations,
    }),
    relations,
    previousRelations,
  };
};

// Fields the caller cannot read are removed from events, and must not read as empty
const hasConditionFields = ({
  conditionReads,
  record,
  previousRecord,
}: {
  conditionReads: ConditionReads;
  record: ConditionRecord;
  previousRecord?: ConditionRecord;
}) =>
  conditionReads.eventFieldNames.every((fieldName) => fieldName in record) &&
  (!isDefined(previousRecord) ||
    conditionReads.previousFieldNames.every(
      (fieldName) => fieldName in previousRecord,
    ));

type DatabaseEventTriggerMatch<TEvent extends ObjectRecordEvent> = {
  events: TEvent[];
  conditionErrorMessage?: string;
};

type ConditionEvaluator = {
  compilation: ExpressionCompilationResult;
  evaluate: (params: {
    event: ObjectRecordEvent;
    record: ConditionRecord;
    previousRecord?: ConditionRecord;
    now: string;
  }) => ValidationRuleEvaluationResult;
};

const buildTreeConditionEvaluator = ({
  conditionTree,
  fields,
}: {
  conditionTree: StoredExpressionTree;
  fields: ExpressionFieldDescriptor[];
}): ConditionEvaluator => {
  const node = parseStoredExpressionTree({ tree: conditionTree });

  if (!isDefined(node)) {
    return {
      compilation: { isValid: false, errorMessage: 'Expression is empty' },
      evaluate: () => ({
        status: 'errored',
        errorMessage: 'Expression is empty',
      }),
    };
  }

  const evaluate = createValidationRuleExpressionNodeEvaluator({
    node,
    fields,
    variableRootNames:
      DATABASE_EVENT_TRIGGER_CONDITION_COMPILE_OPTIONS.variableRootNames,
  });

  return {
    // Compiling against the object's fields also rejects a field a wildcard trigger's object lacks
    compilation: compileValidationRuleExpressionNode({
      node,
      fields,
      ...DATABASE_EVENT_TRIGGER_CONDITION_COMPILE_OPTIONS,
      // A stored tree can be a converted workflow filter, which no written condition can be
      shouldAllowInternalFunctions: true,
    }),
    evaluate: ({ event, ...records }) =>
      evaluate({
        ...records,
        variables: { [EXPRESSION_EVENT_VARIABLE_NAME]: event },
      }),
  };
};

// TODO(@FelixMalfait): drop once every trigger condition is stored as a tree
const buildTextConditionEvaluator = ({
  condition,
  fields,
}: {
  condition: string;
  fields: ExpressionFieldDescriptor[];
}): ConditionEvaluator => ({
  compilation: compileValidationRuleExpression({
    expression: condition,
    fields,
  }),
  evaluate: createValidationRuleEvaluator({ expression: condition, fields }),
});

// A condition that fails to evaluate matches nothing, and the caller logs why
export const filterEventsMatchingDatabaseEventTrigger = async <
  TEvent extends ObjectRecordEvent,
>({
  events,
  eventName,
  watchedFields,
  condition: storedCondition,
  conditionTree,
  fields,
  findRelatedRecords,
}: {
  events: TEvent[];
  eventName: string;
  watchedFields?: string[];
  condition?: string;
  conditionTree?: StoredExpressionTree;
  fields: ExpressionFieldDescriptor[];
  findRelatedRecords?: FindDatabaseEventRelatedRecords;
}): Promise<DatabaseEventTriggerMatch<TEvent>> => {
  const eventsWithWatchedFields = filterEventsByUpdatedFields({
    events,
    eventName,
    watchedFields,
  });

  if (!isDefined(conditionTree) && !isNonEmptyString(storedCondition)) {
    return { events: eventsWithWatchedFields };
  }

  const { compilation, evaluate } = isDefined(conditionTree)
    ? buildTreeConditionEvaluator({ conditionTree, fields })
    : buildTextConditionEvaluator({ condition: storedCondition ?? '', fields });

  if (!compilation.isValid) {
    return { events: [], conditionErrorMessage: compilation.errorMessage };
  }

  const { action } = parseEventNameOrThrow(eventName);
  const conditionReads = toConditionReads({
    boundPaths: Object.keys(compilation.bindings),
    fields,
  });
  let conditionErrorMessage: string | undefined;

  const readableEvents = eventsWithWatchedFields
    .map((event) => ({
      event,
      ...getValidationRuleRecordsFromDatabaseEvent({ event, action }),
    }))
    .filter((eventRecords) => {
      const isReadable = hasConditionFields({
        conditionReads,
        ...eventRecords,
      });

      if (!isReadable) {
        conditionErrorMessage =
          'The condition reads a field this trigger cannot see';
      }

      return isReadable;
    });

  const relatedRecordsLoad = await loadDatabaseEventConditionRelatedRecords({
    relations: conditionReads.relations,
    records: readableEvents.map(({ record }) => record),
    findRelatedRecords,
  });

  if ('errorMessage' in relatedRecordsLoad) {
    return {
      events: [],
      conditionErrorMessage: relatedRecordsLoad.errorMessage,
    };
  }

  const { relatedRecordsByRelation } = relatedRecordsLoad;

  const now = new Date().toISOString();
  const matchingEvents: TEvent[] = [];

  for (const { event, record, previousRecord } of readableEvents) {
    const result = evaluate({
      event,
      record: toApiShapedDatabaseEventRecord({
        record,
        relations: conditionReads.relations,
        relatedRecordsByRelation,
      }),
      // Only the id of a previous relation is read, so nothing is loaded for it
      previousRecord: isDefined(previousRecord)
        ? toApiShapedDatabaseEventRecord({
            record: previousRecord,
            relations: conditionReads.previousRelations,
            relatedRecordsByRelation: new Map(),
          })
        : undefined,
      now,
    });

    if (result.status === 'passed') {
      matchingEvents.push(event);
    } else if (result.status === 'errored') {
      conditionErrorMessage = result.errorMessage;
    }
  }

  return { events: matchingEvents, conditionErrorMessage };
};
