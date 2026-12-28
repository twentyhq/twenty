import { isDefined } from 'twenty-shared/utils';

import { type RecordEventToMatch } from 'src/engine/core-modules/trigger/types/record-event-to-match.type';
import { type TriggerTargetType } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { isTriggerListeningToRecordEvent } from 'src/engine/core-modules/trigger/utils/is-trigger-listening-to-record-event.util';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';

// Workflows are matched in the emitting process, so they are not among these
export const QUEUE_DISPATCHED_TRIGGER_TARGET_TYPES: TriggerTargetType[] = [
  'LOGIC_FUNCTION',
  'AGENT',
];

const findQueueDispatchedTargetType = ({
  logicFunctionId,
  agentId,
}: Pick<FlatTrigger, 'logicFunctionId' | 'agentId'>):
  | TriggerTargetType
  | undefined => {
  if (isDefined(logicFunctionId)) {
    return 'LOGIC_FUNCTION';
  }

  return isDefined(agentId) ? 'AGENT' : undefined;
};

// Naming the targets keeps a worker of 2.76, which reads `company.*` as including upserts, off the others
export const findTriggerTargetTypesListeningToRecordEvent = ({
  flatTriggerMaps,
  recordEvent,
}: {
  flatTriggerMaps: {
    byUniversalIdentifier: Partial<
      Record<
        string,
        Pick<
          FlatTrigger,
          'type' | 'settings' | 'isActive' | 'logicFunctionId' | 'agentId'
        >
      >
    >;
  };
  recordEvent: RecordEventToMatch;
}): TriggerTargetType[] => {
  const listeningTargetTypes = new Set(
    Object.values(flatTriggerMaps.byUniversalIdentifier)
      .filter(isDefined)
      .filter(
        (flatTrigger) =>
          flatTrigger.isActive &&
          isTriggerListeningToRecordEvent({
            trigger: flatTrigger,
            recordEvent,
          }),
      )
      .map(findQueueDispatchedTargetType),
  );

  return QUEUE_DISPATCHED_TRIGGER_TARGET_TYPES.filter((targetType) =>
    listeningTargetTypes.has(targetType),
  );
};
