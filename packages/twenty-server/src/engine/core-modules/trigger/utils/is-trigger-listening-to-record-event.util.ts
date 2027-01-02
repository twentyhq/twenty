import { isNull } from '@sniptt/guards';
import {
  type TriggerSettings,
  type TriggerType,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type RecordEventToMatch } from 'src/engine/core-modules/trigger/types/record-event-to-match.type';
import { isFlatTriggerOfType } from 'src/engine/metadata-modules/flat-trigger/utils/is-flat-trigger-of-type.util';

export const isTriggerListeningToRecordEvent = ({
  trigger,
  recordEvent: { objectMetadataId, action },
}: {
  trigger: { type: TriggerType; settings: TriggerSettings };
  recordEvent: RecordEventToMatch;
}): boolean => {
  if (!isFlatTriggerOfType(trigger, 'DATABASE_EVENT')) {
    return false;
  }

  const { objectMetadataId: listenedObjectMetadataId, action: listenedAction } =
    trigger.settings;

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
