import { isDefined } from 'twenty-shared/utils';

import { canRunReadRecordPath } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/variable-returned-by-run/can-run-read-record-path.util';
import { parseDatabaseEventName } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/variable-returned-by-run/parse-database-event-name.util';
import { type WorkflowDataModel } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/variable-returned-by-run/workflow-data-model.type';

const DATABASE_EVENT_KEYS = [
  'eventId',
  'recordId',
  'userId',
  'userWorkspaceId',
  'workspaceMemberId',
  'actor',
];

export const isReturnedByDatabaseEvent = ({
  eventName,
  propertyPath,
  dataModel,
}: {
  eventName: string;
  propertyPath: string[];
  dataModel: WorkflowDataModel;
}): boolean => {
  const event = parseDatabaseEventName(eventName);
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
