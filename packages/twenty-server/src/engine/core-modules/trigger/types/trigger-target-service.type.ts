import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type EventOccurrence } from 'twenty-shared/application';
import { type ObjectRecordEvent } from 'twenty-shared/database-events';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import {
  type DispatchableAppEventTrigger,
  type DispatchableCronTrigger,
  type DispatchableDatabaseEventTrigger,
  type DispatchableOnceTrigger,
  type DispatchableTrigger,
} from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type TriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';

export type TriggerWithApplication<TTrigger> = {
  trigger: TTrigger;
  application: FlatApplication;
};

export type TriggerRecordEventMatch<TTarget extends TriggerTarget> =
  TriggerWithApplication<DispatchableDatabaseEventTrigger<TTarget>> & {
    events: ObjectRecordEvent[];
  };

// What differs per target once a trigger fired: who it runs as, admission, payload shape and queue
export type TriggerTargetService<TTarget extends TriggerTarget> = {
  type: TTarget['type'];

  findTriggers: (
    workspaceId: string,
  ) => Promise<DispatchableTrigger<TTarget>[]>;

  // None once every cron trigger of the target is a trigger row
  findWorkspaceIdsHavingCronTriggersOutsideTriggerRows: () => Promise<string[]>;

  isApplicationReady?: (application: FlatApplication) => boolean;

  // Set when runs act as an agent, on top of the application
  getActingAgentId?: (target: TTarget) => string;

  // Set when runs act as a member instead of the application; null once that member lost access
  findActingMemberAuthContext?: (args: {
    workspaceId: string;
    target: TTarget;
  }) => Promise<UserWorkspaceAuthContext | null>;

  // Runs once per batch; the returned function gives the events a trigger is matched against
  prepareRecordEventBatch?: (args: {
    workspaceEventBatch: WorkspaceEventBatch<ObjectRecordEvent>;
    triggers: TriggerWithApplication<
      DispatchableDatabaseEventTrigger<TTarget>
    >[];
  }) => Promise<
    (
      trigger: TriggerWithApplication<
        DispatchableDatabaseEventTrigger<TTarget>
      >,
    ) => ObjectRecordEvent[]
  >;

  enqueueRecordEventRuns: (args: {
    workspaceEventBatch: WorkspaceEventBatch<ObjectRecordEvent>;
    matches: TriggerRecordEventMatch<TTarget>[];
    // Deterministic across retries of one dispatch, when the caller has one
    dispatchId: string | undefined;
  }) => Promise<void>;

  // Hashed into the spread offset, so it never changes for a trigger that already runs
  getCronSpreadIdentifier: (
    trigger: DispatchableCronTrigger<TTarget>,
  ) => string;

  resolveCronDeduplicationKey: (args: {
    workspaceId: string;
    trigger: DispatchableCronTrigger<TTarget>;
  }) => Promise<string>;

  enqueueCronRun: (
    args: TriggerWithApplication<DispatchableCronTrigger<TTarget>> & {
      workspaceId: string;
      firedAt: Date;
    },
  ) => Promise<void>;

  // The run removes the trigger, which is due on every tick until then
  enqueueOnceRun?: (
    args: TriggerWithApplication<DispatchableOnceTrigger<TTarget>> & {
      workspaceId: string;
      firedAt: Date;
    },
  ) => Promise<void>;

  isListeningToAppEventEmitter: (args: {
    trigger: DispatchableAppEventTrigger<TTarget>;
    emittingApplicationId: string;
    connectedAccountId: string | undefined;
  }) => boolean;

  // Throws when the occurrence is refused, so the emitter can report it
  enqueueAppEventRuns: (args: {
    workspaceId: string;
    emittingApplicationId: string;
    eventUniversalIdentifier: string;
    occurrence: EventOccurrence;
    triggers: TriggerWithApplication<DispatchableAppEventTrigger<TTarget>>[];
  }) => Promise<void>;
};
