import { isDefined } from 'twenty-shared/utils';

import { canRunReadRecordPath } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/variable-returned-by-run/can-run-read-record-path.util';
import { parseDatabaseEventName } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/variable-returned-by-run/parse-database-event-name.util';
import { type WorkflowDataModel } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/variable-returned-by-run/workflow-data-model.type';

export const isReturnedByWaitForEvent = ({
  eventName,
  propertyPath,
  dataModel,
}: {
  eventName: string;
  propertyPath: string[];
  dataModel: WorkflowDataModel;
}): boolean => {
  const event = parseDatabaseEventName(eventName);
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
