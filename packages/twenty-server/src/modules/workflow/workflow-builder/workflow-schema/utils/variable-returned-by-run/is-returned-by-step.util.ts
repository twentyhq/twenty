import { isDefined } from 'twenty-shared/utils';
import {
  workflowActionSchema,
  WorkflowActionType,
} from 'twenty-shared/workflow';

import { canRunReadRecordPath } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/variable-returned-by-run/can-run-read-record-path.util';
import { isReturnedByWaitForEvent } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/variable-returned-by-run/is-returned-by-wait-for-event.util';
import { type WorkflowDataModel } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/variable-returned-by-run/workflow-data-model.type';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export const isReturnedByStep = ({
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
    // An email returns more than its output schema lists
    case WorkflowActionType.SEND_EMAIL:
      return true;
    default:
      return false;
  }
};
