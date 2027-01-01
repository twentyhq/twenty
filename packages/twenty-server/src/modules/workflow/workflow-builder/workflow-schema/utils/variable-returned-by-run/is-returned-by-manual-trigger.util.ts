import {
  resolveVariablePathInOutputSchema,
  WORKFLOW_TRIGGER_PAYLOAD_KEY,
} from 'twenty-shared/workflow';

import { canRunReadRecordPath } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/variable-returned-by-run/can-run-read-record-path.util';
import { type WorkflowDataModel } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/variable-returned-by-run/workflow-data-model.type';
import { type WorkflowManualTrigger } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

export const isReturnedByManualTrigger = ({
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
