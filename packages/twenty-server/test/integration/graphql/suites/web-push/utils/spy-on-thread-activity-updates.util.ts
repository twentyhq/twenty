import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { isDefined } from 'twenty-shared/utils';

import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { type WorkspaceEventEmitter } from 'src/engine/workspace-event-emitter/workspace-event-emitter';

export const spyOnThreadActivityUpdates = () => {
  const emitDatabaseBatchEvent = jest.spyOn(
    getAppProviderByClassName<WorkspaceEventEmitter>('WorkspaceEventEmitter'),
    'emitDatabaseBatchEvent',
  );

  return (threadId: string) =>
    emitDatabaseBatchEvent.mock.calls
      .map(([batch]) => batch)
      .filter(isDefined)
      .filter(
        (batch) =>
          batch.objectMetadataNameSingular === 'inboxThread' &&
          batch.action === DatabaseEventAction.UPDATED,
      )
      .flatMap((batch) => batch.events)
      .flatMap(({ recordId, properties }) => {
        if (
          recordId !== threadId ||
          !('updatedFields' in properties) ||
          !properties.updatedFields?.includes('lastActivityAt')
        ) {
          return [];
        }

        return [
          {
            updatedFields: properties.updatedFields,
            after: properties.after,
          },
        ];
      });
};
