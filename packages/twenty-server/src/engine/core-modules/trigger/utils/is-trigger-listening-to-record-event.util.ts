import { isNull } from '@sniptt/guards';
import {
  type TriggerSettings,
  type TriggerType,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type RecordEventToMatch } from 'src/engine/core-modules/trigger/types/record-event-to-match.type';

export const isTriggerListeningToRecordEvent = <
  TTrigger extends { type: TriggerType; settings: TriggerSettings },
>(
  trigger: TTrigger,
  { objectMetadataId, action }: RecordEventToMatch,
): trigger is Extract<TTrigger, { type: 'DATABASE_EVENT' }> => {
  if (trigger.type !== 'DATABASE_EVENT') {
    return false;
  }

  const { objectMetadataId: listenedObjectMetadataId, action: listenedAction } =
    trigger.settings as TriggerSettings<'DATABASE_EVENT'>;

  // An upsert comes next to its created or updated event, so only a trigger naming it gets it
  const isListeningToAction = isDefined(listenedAction)
    ? listenedAction === action
    : action !== 'upserted';

  // Null names an object that is gone, which no event carries
  if (isNull(listenedObjectMetadataId)) {
    return false;
  }

  return (
    isListeningToAction &&
    (!isDefined(listenedObjectMetadataId) ||
      listenedObjectMetadataId === objectMetadataId)
  );
};
