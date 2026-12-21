import { isDefined } from 'twenty-shared/utils';
import {
  canRunReadVariable,
  parseVariablePath,
  resolveVariablePathInOutputSchema,
  TRIGGER_STEP_ID,
  WORKFLOW_TRIGGER_PAYLOAD_KEY,
  workflowActionSchema,
  WorkflowActionType,
  workflowTriggerSchema,
} from 'twenty-shared/workflow';

import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { checkStringIsDatabaseEventAction } from 'src/engine/workspace-event-emitter/utils/check-string-is-database-event-action';
import {
  canRunReadRecordPath,
  type WorkflowDataModel,
} from 'src/modules/workflow/workflow-builder/workflow-schema/utils/can-run-read-record-path.util';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import {
  type WorkflowManualTrigger,
  type WorkflowTrigger,
  WorkflowTriggerType,
} from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

type EventRecordSide = 'before' | 'after';

const EVENT_RECORDS_BY_ACTION: Record<
  DatabaseEventAction,
  { sides: EventRecordSide[]; sidesWithRelations: EventRecordSide[] }
> = {
  [DatabaseEventAction.CREATED]: {
    sides: ['after'],
    sidesWithRelations: ['after'],
  },
  [DatabaseEventAction.UPDATED]: {
    sides: ['before', 'after'],
    sidesWithRelations: ['before', 'after'],
  },
  [DatabaseEventAction.DELETED]: {
    sides: ['before', 'after'],
    sidesWithRelations: ['before'],
  },
  [DatabaseEventAction.DESTROYED]: {
    sides: ['before'],
    sidesWithRelations: ['before'],
  },
  [DatabaseEventAction.RESTORED]: {
    sides: ['before', 'after'],
    sidesWithRelations: ['after'],
  },
  [DatabaseEventAction.UPSERTED]: {
    sides: ['before', 'after'],
    sidesWithRelations: [],
  },
};

const DATABASE_EVENT_KEYS = [
  'eventId',
  'recordId',
  'userId',
  'userWorkspaceId',
  'workspaceMemberId',
  'actor',
];

const parseEventName = (eventName: string) => {
  const [objectName, action] = eventName.split('.');

  return checkStringIsDatabaseEventAction(action)
    ? { objectName, ...EVENT_RECORDS_BY_ACTION[action] }
    : undefined;
};

const isReturnedByDatabaseEvent = ({
  eventName,
  propertyPath,
  dataModel,
}: {
  eventName: string;
  propertyPath: string[];
  dataModel: WorkflowDataModel;
}): boolean => {
  const event = parseEventName(eventName);
  const [rootKey, propertyKey, ...recordPath] = propertyPath;

  if (!isDefined(event) || rootKey !== 'properties') {
    return DATABASE_EVENT_KEYS.includes(rootKey);
  }

  const { objectName, sides, sidesWithRelations } = event;

  if (propertyKey === 'updatedFields' || propertyKey === 'diff') {
    return sides.length > 1;
  }

  const side = sides.find((eventSide) => eventSide === propertyKey);

  return (
    isDefined(side) &&
    canRunReadRecordPath({
      objectName,
      recordPath,
      loadedRelations: sidesWithRelations.includes(side)
        ? 'MANY_TO_ONE'
        : 'NONE',
      dataModel,
    })
  );
};

const isReturnedByWaitForEvent = ({
  eventName,
  propertyPath,
  dataModel,
}: {
  eventName: string;
  propertyPath: string[];
  dataModel: WorkflowDataModel;
}): boolean => {
  const event = parseEventName(eventName);
  const [rootKey, ...recordPath] = propertyPath;

  if (!isDefined(event) || rootKey === 'eventName') {
    return rootKey === 'eventName';
  }

  const hasBothSides = event.sides.length > 1;

  if (rootKey === 'updatedFields') {
    return hasBothSides;
  }

  return (
    (rootKey === 'record' || (rootKey === 'before' && hasBothSides)) &&
    canRunReadRecordPath({
      objectName: event.objectName,
      recordPath,
      loadedRelations: 'NONE',
      dataModel,
    })
  );
};

const isReturnedByManualTrigger = ({
  trigger,
  propertyPath,
  dataModel,
}: {
  trigger: WorkflowManualTrigger;
  propertyPath: string[];
  dataModel: WorkflowDataModel;
}): boolean => {
  const { availability, outputSchema } = trigger.settings;
  const [rootKey, ...payloadPath] = propertyPath;

  if (rootKey !== WORKFLOW_TRIGGER_PAYLOAD_KEY) {
    return false;
  }

  if (availability?.type === 'SINGLE_RECORD') {
    return canRunReadRecordPath({
      objectName: availability.objectNameSingular,
      recordPath: payloadPath,
      loadedRelations: 'MANY_TO_ONE',
      dataModel,
    });
  }

  return resolveVariablePathInOutputSchema({
    schema: outputSchema,
    propertyPath: [WORKFLOW_TRIGGER_PAYLOAD_KEY, ...payloadPath],
  }).found;
};

const isReturnedByTrigger = ({
  trigger,
  propertyPath,
  dataModel,
}: {
  trigger: WorkflowTrigger | null | undefined;
  propertyPath: string[];
  dataModel: WorkflowDataModel;
}): boolean => {
  if (
    !isDefined(trigger) ||
    !workflowTriggerSchema.safeParse(trigger).success
  ) {
    return false;
  }

  switch (trigger.type) {
    case WorkflowTriggerType.DATABASE_EVENT:
      return isReturnedByDatabaseEvent({
        eventName: trigger.settings.eventName,
        propertyPath,
        dataModel,
      });
    case WorkflowTriggerType.MANUAL:
      return isReturnedByManualTrigger({ trigger, propertyPath, dataModel });
    default:
      return false;
  }
};

const isReturnedByStep = ({
  step,
  propertyPath,
  dataModel,
}: {
  step: WorkflowAction | undefined;
  propertyPath: string[];
  dataModel: WorkflowDataModel;
}): boolean => {
  if (!isDefined(step) || !workflowActionSchema.safeParse(step).success) {
    return false;
  }

  const [rootKey, ...nestedPath] = propertyPath;

  switch (step.type) {
    case WorkflowActionType.CREATE_RECORD:
    case WorkflowActionType.UPDATE_RECORD:
    case WorkflowActionType.DELETE_RECORD:
    case WorkflowActionType.UPSERT_RECORD:
    case WorkflowActionType.PICK_RECORD:
      return canRunReadRecordPath({
        objectName: step.settings.input.objectName,
        recordPath: propertyPath,
        loadedRelations: 'NONE',
        dataModel,
      });
    case WorkflowActionType.FIND_RECORDS:
      return (
        rootKey === 'first' &&
        canRunReadRecordPath({
          objectName: step.settings.input.objectName,
          recordPath: nestedPath,
          loadedRelations: 'NONE',
          dataModel,
        })
      );
    case WorkflowActionType.FORM: {
      const objectName = step.settings.input.find(
        ({ name, type }) => name === rootKey && type === 'RECORD',
      )?.settings?.objectName;

      return (
        isDefined(objectName) &&
        canRunReadRecordPath({
          objectName,
          recordPath: nestedPath,
          loadedRelations: 'ALL_EXCEPT_MORPH',
          dataModel,
        })
      );
    }
    case WorkflowActionType.WAIT_FOR_EVENT:
      return isReturnedByWaitForEvent({
        eventName: step.settings.input.eventName,
        propertyPath,
        dataModel,
      });
    default:
      return false;
  }
};

export const isVariableReturnedByRun = ({
  variable,
  trigger,
  steps,
  ...dataModel
}: WorkflowDataModel & {
  variable: string;
  trigger: WorkflowTrigger | null | undefined;
  steps: WorkflowAction[];
}): boolean => {
  if (!canRunReadVariable(variable)) {
    return false;
  }

  const [stepId, ...propertyPath] = parseVariablePath(variable);

  return stepId === TRIGGER_STEP_ID
    ? isReturnedByTrigger({ trigger, propertyPath, dataModel })
    : isReturnedByStep({
        step: steps.find(({ id }) => id === stepId),
        propertyPath,
        dataModel,
      });
};
