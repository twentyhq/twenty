import { isDefined } from 'twenty-shared/utils';
import { workflowTriggerSchema } from 'twenty-shared/workflow';

import { isReturnedByDatabaseEvent } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/variable-returned-by-run/is-returned-by-database-event.util';
import { isReturnedByManualTrigger } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/variable-returned-by-run/is-returned-by-manual-trigger.util';
import { type WorkflowDataModel } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/variable-returned-by-run/workflow-data-model.type';
import {
  type WorkflowTrigger,
  WorkflowTriggerType,
} from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

export const isReturnedByTrigger = ({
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
