import chunk from 'lodash.chunk';

import { isDefined } from 'twenty-shared/utils';

import type { ObjectRecordEvent } from 'twenty-shared/database-events';

import { type LogicFunctionTriggerJobData } from 'src/engine/core-modules/logic-function/logic-function-trigger/jobs/logic-function-trigger.job';
import { MAX_EVENTS_PER_TRIGGER_JOB } from 'src/engine/core-modules/logic-function/logic-function-trigger/triggers/database-event/constants/max-events-per-trigger-job.constant';
import type { WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';

export const buildLogicFunctionRecordEventJobData = ({
  workspaceEventBatch,
  logicFunctionId,
  batchMode,
  events,
}: {
  workspaceEventBatch: WorkspaceEventBatch<ObjectRecordEvent>;
  logicFunctionId: string;
  batchMode: boolean | undefined;
  events: ObjectRecordEvent[];
}): LogicFunctionTriggerJobData[] => {
  const { events: _events, ...batchEventInfo } = workspaceEventBatch;
  const { workspaceId } = workspaceEventBatch;

  if (batchMode !== true) {
    return events.map((event) => ({
      logicFunctionId,
      workspaceId,
      payload: { ...batchEventInfo, ...omitInternalEventFields(event) },
      ...buildAuthContext(event),
    }));
  }

  // A job carries a single auth context, so events acted by different users can never share one
  return groupEventsByAuthContext(events).flatMap((eventsSharingAuthContext) =>
    chunk(eventsSharingAuthContext, MAX_EVENTS_PER_TRIGGER_JOB).map(
      (eventsChunk) => ({
        logicFunctionId,
        workspaceId,
        payload: {
          ...batchEventInfo,
          events: eventsChunk.map(omitInternalEventFields),
        },
        ...buildAuthContext(eventsChunk[0]),
      }),
    ),
  );
};

// The actor feeds the timeline only; keep it out of the app event contract
const omitInternalEventFields = ({
  actor: _actor,
  ...event
}: ObjectRecordEvent): ObjectRecordEvent => event;

const buildAuthContext = (event: ObjectRecordEvent) => ({
  ...(isDefined(event.userId) ? { userId: event.userId } : {}),
  ...(isDefined(event.userWorkspaceId)
    ? { userWorkspaceId: event.userWorkspaceId }
    : {}),
});

const groupEventsByAuthContext = (
  events: ObjectRecordEvent[],
): ObjectRecordEvent[][] => {
  const eventsByAuthContext = new Map<string, ObjectRecordEvent[]>();

  for (const event of events) {
    const authContextKey = `${event.userId ?? ''}:${event.userWorkspaceId ?? ''}`;
    const eventsSharingAuthContext = eventsByAuthContext.get(authContextKey);

    if (isDefined(eventsSharingAuthContext)) {
      eventsSharingAuthContext.push(event);
    } else {
      eventsByAuthContext.set(authContextKey, [event]);
    }
  }

  return [...eventsByAuthContext.values()];
};
