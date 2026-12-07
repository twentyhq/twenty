import { type TimelineActivityTypeSnapshot } from 'twenty-shared/timeline';
import { type ActorMetadata, FieldActorSource } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

type TimelineActivityMergeKeyArgs = {
  recordId: string;
  workspaceMemberId: string | null | undefined;
  actor?: ActorMetadata | null;
  timelineActivityTypeId: string;
  timelineActivityTypeSnapshot: TimelineActivityTypeSnapshot | null;
};

// Rows written before actors were stored default to a MANUAL "System" actor,
// so MANUAL keeps merging on the workspace member alone
const buildActorMergeIdentity = ({
  workspaceMemberId,
  actor,
}: Pick<TimelineActivityMergeKeyArgs, 'workspaceMemberId' | 'actor'>) => {
  if (
    isDefined(workspaceMemberId) ||
    !isDefined(actor) ||
    actor.source === FieldActorSource.MANUAL
  ) {
    return null;
  }

  return [
    actor.source,
    actor.context?.workflowId ??
      actor.context?.agentId ??
      actor.context?.applicationId ??
      actor.name,
  ];
};

export const buildTimelineActivityMergeKey = ({
  recordId,
  workspaceMemberId,
  actor,
  timelineActivityTypeId,
  timelineActivityTypeSnapshot,
}: TimelineActivityMergeKeyArgs): string =>
  JSON.stringify([
    recordId,
    workspaceMemberId ?? null,
    timelineActivityTypeId,
    timelineActivityTypeSnapshot?.universalIdentifier,
    timelineActivityTypeSnapshot?.action,
    timelineActivityTypeSnapshot?.objectUniversalIdentifier,
    buildActorMergeIdentity({ workspaceMemberId, actor }),
  ]);

export const buildTimelineActivityMergeKeyCandidates = (
  args: TimelineActivityMergeKeyArgs,
): string[] => {
  const exactKey = buildTimelineActivityMergeKey(args);

  if (args.timelineActivityTypeSnapshot === null) {
    return [exactKey];
  }

  return [
    exactKey,
    buildTimelineActivityMergeKey({
      ...args,
      timelineActivityTypeSnapshot: null,
    }),
  ];
};
