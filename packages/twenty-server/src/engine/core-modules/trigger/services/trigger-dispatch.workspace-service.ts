import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isNonEmptyString, isNull } from '@sniptt/guards';
import { type EventOccurrence } from 'twenty-shared/application';
import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import { isValidCronTriggerSpreadMs } from 'twenty-shared/logic-function';
import { isDefined } from 'twenty-shared/utils';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import { In, Repository } from 'typeorm';

import { AuthException } from 'src/engine/core-modules/auth/auth.exception';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { findActiveFlatApplicationById } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-id.util';
import { CronTriggerDeduplicationService } from 'src/engine/core-modules/cron/services/cron-trigger-deduplication.service';
import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { DISPATCH_WORKSPACE_CRON_TRIGGERS_JOB_NAME } from 'src/engine/core-modules/trigger/constants/dispatch-workspace-cron-triggers-job-name.constant';
import { type DispatchWorkspaceCronTriggersJobData } from 'src/engine/core-modules/trigger/types/dispatch-workspace-cron-triggers-job-data.type';
import { LogicFunctionTriggerTargetService } from 'src/engine/core-modules/logic-function/logic-function-trigger/logic-function-trigger-target.service';
import {
  type DispatchableAppEventTrigger,
  type DispatchableCronTrigger,
  type DispatchableDatabaseEventTrigger,
  type DispatchableTrigger,
} from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import {
  type TriggerActingMember,
  type TriggerRecordEventMatch,
  type TriggerTargetService,
  type TriggerWithApplication,
} from 'src/engine/core-modules/trigger/types/trigger-target-service.type';
import {
  type TriggerTarget,
  type TriggerTargetType,
} from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { computeCronTriggerSpreadOffsetMs } from 'src/engine/core-modules/trigger/utils/compute-cron-trigger-spread-offset-ms.util';
import { isDispatchableTriggerListeningToRecordEvent } from 'src/engine/core-modules/trigger/utils/is-dispatchable-trigger-listening-to-record-event.util';
import { isLegacyDatabaseEventTriggerSettings } from 'src/engine/core-modules/trigger/utils/is-legacy-database-event-trigger-settings.util';
import { isTriggerListeningToAppEventOccurrence } from 'src/engine/core-modules/trigger/utils/is-trigger-listening-to-app-event-occurrence.util';
import { matchAppEventOccurrenceCondition } from 'src/engine/core-modules/trigger/utils/match-app-event-occurrence-condition.util';
import { UserWorkspaceAuthContextService } from 'src/engine/core-modules/user-workspace/services/user-workspace-auth-context.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { ConversationTriggerTargetService } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/services/conversation-trigger-target.service';
import { AgentTriggerTargetService } from 'src/engine/metadata-modules/ai/ai-agent-trigger/services/agent-trigger-target.service';
import { type OccurrenceConnectedAccount } from 'src/engine/core-modules/trigger/types/occurrence-connected-account.type';
import { isConnectedAccountUsableByCaller } from 'src/engine/metadata-modules/connected-account/utils/is-connected-account-usable-by-caller.util';
import { runOncePerAppEventOccurrence } from 'src/engine/metadata-modules/event-metadata/utils/run-once-per-app-event-occurrence.util';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { RecordEventPermissionsReadService } from 'src/engine/permissions/record-event-permissions-read.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { DatabaseEventTriggerConditionService } from 'src/engine/workspace-event-emitter/services/database-event-trigger-condition.service';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';
import { type TriggerFilterSettings } from 'src/modules/workflow/workflow-trigger/automated-trigger/constants/automated-trigger-settings';
import { WorkflowTriggerTargetWorkspaceService } from 'src/modules/workflow/workflow-trigger/automated-trigger/workspace-services/workflow-trigger-target.workspace-service';
import { isTriggerPayloadMatchingFilter } from 'src/modules/workflow/workflow-trigger/utils/is-trigger-payload-matching-filter.util';

type RunForTargetService = <TTarget extends TriggerTarget>(
  targetService: TriggerTargetService<TTarget>,
  triggers: TriggerWithApplication<DispatchableTrigger<TTarget>>[],
) => Promise<void>;

@Injectable()
export class TriggerDispatchWorkspaceService {
  private readonly logger = new Logger(TriggerDispatchWorkspaceService.name);

  constructor(
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    @InjectMessageQueue(MessageQueue.triggerQueue)
    private readonly triggerQueueService: MessageQueueService,
    @InjectCacheStorage(CacheStorageNamespace.EngineWorkspace)
    private readonly cacheStorage: CacheStorageService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly userWorkspaceAuthContextService: UserWorkspaceAuthContextService,
    private readonly recordEventPermissionsReadService: RecordEventPermissionsReadService,
    private readonly applicationAccessService: ApplicationAccessService,
    private readonly databaseEventTriggerConditionService: DatabaseEventTriggerConditionService,
    private readonly cronTriggerDeduplicationService: CronTriggerDeduplicationService,
    private readonly exceptionHandlerService: ExceptionHandlerService,
    private readonly logicFunctionTriggerTargetService: LogicFunctionTriggerTargetService,
    private readonly agentTriggerTargetService: AgentTriggerTargetService,
    private readonly workflowTriggerTargetWorkspaceService: WorkflowTriggerTargetWorkspaceService,
    private readonly conversationTriggerTargetService: ConversationTriggerTargetService,
  ) {}

  async dispatchRecordEventBatch({
    workspaceEventBatch,
    targetTypes,
    dispatchId,
  }: {
    workspaceEventBatch: WorkspaceEventBatch<ObjectRecordEvent>;
    targetTypes?: TriggerTargetType[];
    dispatchId?: string;
  }): Promise<void> {
    const { workspaceId } = workspaceEventBatch;

    await this.runForEachTargetService({
      workspaceId,
      targetTypes,
      run: async (targetService, triggers) => {
        const listeningTriggers = triggers.flatMap(
          ({ trigger, application }) =>
            trigger.type === 'DATABASE_EVENT' &&
            isDispatchableTriggerListeningToRecordEvent({
              trigger,
              workspaceEventBatch,
            })
              ? [{ trigger, application }]
              : [],
        );

        if (listeningTriggers.length === 0) {
          return;
        }

        const matches = await this.findRecordEventMatches({
          targetService,
          triggers: listeningTriggers,
          workspaceEventBatch,
        });

        if (matches.length === 0) {
          return;
        }

        await targetService.enqueueRecordEventRuns({
          workspaceEventBatch,
          matches,
          dispatchId,
        });
      },
    });
  }

  async dispatchAppEventOccurrence({
    workspaceId,
    emittingApplicationId,
    eventUniversalIdentifier,
    occurrence,
    connectedAccount,
  }: {
    workspaceId: string;
    emittingApplicationId: string;
    eventUniversalIdentifier: string;
    occurrence: EventOccurrence;
    connectedAccount?: OccurrenceConnectedAccount;
  }): Promise<void> {
    await this.runForEachTargetService({
      workspaceId,
      run: async (targetService, triggers) => {
        const listeningTriggers = triggers.flatMap(
          ({ trigger, application }) =>
            trigger.type === 'APP_EVENT' &&
            isTriggerListeningToAppEventOccurrence({
              trigger,
              occurrence: {
                eventUniversalIdentifier,
                emittingApplicationId,
                connectedAccountId: connectedAccount?.id,
              },
              canListenToOtherApplications:
                targetService.canListenToOtherApplications,
            }) &&
            this.isAppEventOccurrenceMatchingCondition({
              trigger,
              occurrence,
              workspaceId,
            }) &&
            this.isPayloadMatchingFilter({
              trigger,
              filter: trigger.settings.filter,
              payload: occurrence,
              workspaceId,
            })
              ? [{ trigger, application }]
              : [],
        );

        for (const { trigger, application } of listeningTriggers) {
          const member = targetService.getActingMember?.(trigger.target);

          if (
            isDefined(member) &&
            !(await this.canMemberFollowAppEventOccurrence({
              member: { ...member, workspaceId },
              emittingApplicationId,
              connectedAccount,
            }))
          ) {
            continue;
          }

          const runId = `appEvent.${occurrence.id}.${targetService.getAppEventRunKey(trigger)}`;

          await runOncePerAppEventOccurrence({
            cacheStorage: this.cacheStorage,
            claimKey: `app-event-run:${workspaceId}:${targetService.type}:${eventUniversalIdentifier}:${runId}`,
            enqueueRun: () =>
              targetService.enqueueAppEventRun({
                workspaceId,
                trigger,
                application,
                occurrence,
                runId,
              }),
          });
        }
      },
    });
  }

  async enqueueDueCronTriggerDispatches({
    targetTypes,
  }: {
    targetTypes?: TriggerTargetType[];
  } = {}): Promise<void> {
    const firedAt = new Date().toISOString();
    const workspaceIds = await this.findActiveWorkspaceIdsHavingCronTriggers();

    if (workspaceIds.length === 0) {
      return;
    }

    await this.triggerQueueService.bulkAdd<DispatchWorkspaceCronTriggersJobData>(
      DISPATCH_WORKSPACE_CRON_TRIGGERS_JOB_NAME,
      workspaceIds.map((workspaceId) => ({
        data: { workspaceId, firedAt, targetTypes },
        workspaceId,
        isWorkspaceJob: true,
      })),
    );
  }

  async dispatchDueCronTriggers({
    workspaceId,
    firedAt,
    targetTypes,
  }: {
    workspaceId: string;
    firedAt: Date;
    targetTypes?: TriggerTargetType[];
  }): Promise<void> {
    await this.runForEachTargetService({
      workspaceId,
      targetTypes,
      run: async (targetService, triggers) => {
        for (const { trigger, application } of triggers) {
          if (trigger.type === 'CRON') {
            await this.dispatchCronTriggerIfDue({
              targetService,
              trigger,
              application,
              workspaceId,
              now: firedAt,
            });
          }

          if (
            trigger.type === 'ONCE' &&
            Date.parse(trigger.settings.at) <= firedAt.getTime()
          ) {
            await this.runIsolatingTriggerFailure({
              trigger,
              workspaceId,
              run: async () =>
                targetService.enqueueOnceRun?.({
                  trigger,
                  application,
                  workspaceId,
                  firedAt,
                }),
            });
          }
        }
      },
    });
  }

  private async findActiveWorkspaceIdsHavingCronTriggers(): Promise<string[]> {
    const [workspacesHavingCronTriggerRows, ...workspaceIdsOutsideTriggerRows] =
      await Promise.all([
        this.workspaceRepository.query<{ id: string }[]>(
          `SELECT DISTINCT "trigger"."workspaceId" AS id
          FROM "core"."trigger" "trigger"
          WHERE "trigger".type IN ('CRON', 'ONCE') AND "trigger"."isActive"`,
        ),
        this.logicFunctionTriggerTargetService.findWorkspaceIdsHavingCronTriggersOutsideTriggerRows(),
        this.agentTriggerTargetService.findWorkspaceIdsHavingCronTriggersOutsideTriggerRows(),
        this.workflowTriggerTargetWorkspaceService.findWorkspaceIdsHavingCronTriggersOutsideTriggerRows(),
      ]);

    const workspaceIds = [
      ...new Set([
        ...workspacesHavingCronTriggerRows.map(({ id }) => id),
        ...workspaceIdsOutsideTriggerRows.flat(),
      ]),
    ];

    if (workspaceIds.length === 0) {
      return [];
    }

    const activeWorkspaces = await this.workspaceRepository.find({
      select: { id: true },
      where: {
        id: In(workspaceIds),
        activationStatus: WorkspaceActivationStatus.ACTIVE,
      },
    });

    return activeWorkspaces.map(({ id }) => id);
  }

  private async dispatchCronTriggerIfDue<TTarget extends TriggerTarget>({
    targetService,
    trigger,
    application,
    workspaceId,
    now,
  }: TriggerWithApplication<DispatchableCronTrigger<TTarget>> & {
    targetService: TriggerTargetService<TTarget>;
    workspaceId: string;
    now: Date;
  }): Promise<void> {
    await this.runIsolatingTriggerFailure({
      trigger,
      workspaceId,
      run: async () => {
        const { pattern, spreadMs } = trigger.settings;

        // The cron parser reads a missing pattern as "every minute"
        if (!isNonEmptyString(pattern)) {
          return;
        }

        const spreadOffsetMs = isValidCronTriggerSpreadMs(spreadMs)
          ? computeCronTriggerSpreadOffsetMs({
              workspaceId,
              triggerUniversalIdentifier:
                targetService.getCronSpreadIdentifier(trigger),
              spreadMs,
            })
          : 0;

        const shouldDispatch =
          await this.cronTriggerDeduplicationService.shouldDispatch(
            await targetService.resolveCronDeduplicationKey({
              workspaceId,
              trigger,
            }),
            pattern,
            new Date(now.getTime() - spreadOffsetMs),
          );

        if (!shouldDispatch) {
          return;
        }

        await targetService.enqueueCronRun({
          trigger,
          application,
          workspaceId,
          firedAt: now,
        });
      },
    });
  }

  // One failing trigger must not cost the workspace's other triggers their tick
  private async runIsolatingTriggerFailure({
    trigger: { type, universalIdentifier },
    workspaceId,
    run,
  }: {
    trigger: Pick<DispatchableTrigger, 'type' | 'universalIdentifier'>;
    workspaceId: string;
    run: () => Promise<void>;
  }): Promise<void> {
    try {
      await run();
    } catch (error) {
      this.logger.error(
        `Error dispatching ${type} trigger ${universalIdentifier} in workspace ${workspaceId}: ${error}`,
      );
      this.exceptionHandlerService.captureExceptions([error], {
        workspace: { id: workspaceId },
      });
    }
  }

  private async findRecordEventMatches<TTarget extends TriggerTarget>({
    targetService,
    triggers,
    workspaceEventBatch,
  }: {
    targetService: TriggerTargetService<TTarget>;
    triggers: TriggerWithApplication<
      DispatchableDatabaseEventTrigger<TTarget>
    >[];
    workspaceEventBatch: WorkspaceEventBatch<ObjectRecordEvent>;
  }): Promise<TriggerRecordEventMatch<TTarget>[]> {
    const {
      workspaceId,
      name: eventName,
      objectMetadata,
    } = workspaceEventBatch;

    const getPreparedEvents = await targetService.prepareRecordEventBatch?.({
      workspaceEventBatch,
      triggers,
    });
    const readableEventsByActor = new Map<string, ObjectRecordEvent[]>();
    const memberAuthContextByActor = new Map<
      string,
      UserWorkspaceAuthContext | null
    >();
    const matches: TriggerRecordEventMatch<TTarget>[] = [];

    for (const { trigger, application } of triggers) {
      const agentId = targetService.getActingAgentId?.(trigger.target);
      const actingMember = targetService.getActingMember?.(trigger.target);
      const actorKey = isDefined(actingMember)
        ? `${actingMember.userWorkspaceId}:${actingMember.applicationId ?? ''}`
        : `${application.id}:${agentId ?? ''}`;

      if (isDefined(actingMember) && !memberAuthContextByActor.has(actorKey)) {
        memberAuthContextByActor.set(
          actorKey,
          await this.findMemberAuthContext({ workspaceId, ...actingMember }),
        );
      }

      const memberAuthContext = memberAuthContextByActor.get(actorKey);

      if (isNull(memberAuthContext)) {
        continue;
      }

      if (!readableEventsByActor.has(actorKey)) {
        readableEventsByActor.set(
          actorKey,
          await this.recordEventPermissionsReadService.filterReadableEvents({
            authContext: memberAuthContext ?? {
              type: 'application',
              workspace: { id: workspaceId },
              application,
              agentId,
            },
            eventBatch: workspaceEventBatch,
            events:
              getPreparedEvents?.({ trigger, application }) ??
              workspaceEventBatch.events,
          }),
        );
      }

      const { events: eventsMatchingCondition, conditionErrorMessage } =
        await this.filterEventsMatchingSettings({
          settings: trigger.settings,
          workspaceId,
          objectMetadata,
          events: readableEventsByActor.get(actorKey) ?? [],
          eventName,
          application,
          agentId,
          memberAuthContext,
        });

      if (isDefined(conditionErrorMessage)) {
        this.logger.warn(
          `Condition of trigger ${trigger.universalIdentifier} in workspace ${workspaceId} failed to evaluate: ${conditionErrorMessage}`,
        );
      }

      const events = eventsMatchingCondition.filter((event) =>
        this.isPayloadMatchingFilter({
          trigger,
          filter: trigger.settings.filter,
          payload: event,
          workspaceId,
        }),
      );

      if (events.length > 0) {
        matches.push({ trigger, application, events });
      }
    }

    return matches;
  }

  // Null once the member lost access
  private async canMemberFollowAppEventOccurrence({
    member,
    emittingApplicationId,
    connectedAccount,
  }: {
    member: TriggerActingMember & { workspaceId: string };
    emittingApplicationId: string;
    connectedAccount: OccurrenceConnectedAccount | undefined;
  }): Promise<boolean> {
    if (
      isDefined(connectedAccount) &&
      (isDefined(connectedAccount.archivedAt) ||
        !isConnectedAccountUsableByCaller({
          connectedAccount,
          userWorkspaceId: member.userWorkspaceId,
        }))
    ) {
      return false;
    }

    const authContext = await this.findMemberAuthContext(member);

    return (
      isDefined(authContext) &&
      (await this.applicationAccessService.isReachable({
        authContext,
        callingApplication: authContext.application,
        operation: 'read',
        applicationId: emittingApplicationId,
      }))
    );
  }

  private async findMemberAuthContext(
    member: TriggerActingMember & { workspaceId: string },
  ): Promise<UserWorkspaceAuthContext | null> {
    try {
      return await this.userWorkspaceAuthContextService.resolve(member);
    } catch (error) {
      if (error instanceof AuthException) {
        return null;
      }

      throw error;
    }
  }

  private async filterEventsMatchingSettings({
    settings,
    ...eventsToFilter
  }: {
    settings: DispatchableDatabaseEventTrigger['settings'];
    workspaceId: string;
    objectMetadata: FlatObjectMetadata;
    events: ObjectRecordEvent[];
    eventName: string;
    application: FlatApplication;
    agentId: string | undefined;
    memberAuthContext: UserWorkspaceAuthContext | undefined;
  }) {
    // TODO(@FelixMalfait): remove in 2.78 with the trigger rows fence. Legacy settings are matched as 2.76 matched them
    if (isLegacyDatabaseEventTriggerSettings(settings)) {
      return this.databaseEventTriggerConditionService.filterEventsMatchingLegacySettings(
        { ...eventsToFilter, settings },
      );
    }

    return this.databaseEventTriggerConditionService.filterMatchingEvents({
      ...eventsToFilter,
      watchedFieldMetadataIds: settings.watchedFieldMetadataIds,
      conditionTree: settings.conditionTree,
    });
  }

  // TODO(@FelixMalfait): remove in 2.78 with the trigger rows fence. Only a workflow trigger read from its legacy store has a step filter
  private isPayloadMatchingFilter({
    trigger,
    filter,
    payload,
    workspaceId,
  }: {
    trigger: DispatchableTrigger;
    filter: TriggerFilterSettings | undefined;
    payload: ObjectRecordEvent | EventOccurrence;
    workspaceId: string;
  }): boolean {
    try {
      return isTriggerPayloadMatchingFilter({ filter, payload });
    } catch (error) {
      this.logger.error(
        `Failed to evaluate the filter of trigger ${trigger.universalIdentifier} in workspace ${workspaceId}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );

      return false;
    }
  }

  private isAppEventOccurrenceMatchingCondition({
    trigger,
    occurrence,
    workspaceId,
  }: {
    trigger: Pick<
      DispatchableAppEventTrigger,
      'settings' | 'universalIdentifier'
    >;
    occurrence: EventOccurrence;
    workspaceId: string;
  }): boolean {
    const { isMatching, conditionErrorMessage } =
      matchAppEventOccurrenceCondition({
        conditionTree: trigger.settings.conditionTree,
        occurrence,
      });

    if (isDefined(conditionErrorMessage)) {
      this.logger.warn(
        `Condition of trigger ${trigger.universalIdentifier} in workspace ${workspaceId} failed to evaluate: ${conditionErrorMessage}`,
      );
    }

    return isMatching;
  }

  // A target that fails must not keep the others from dispatching, so the first failure is thrown last
  private async runForEachTargetService({
    workspaceId,
    targetTypes,
    run,
  }: {
    workspaceId: string;
    targetTypes?: TriggerTargetType[];
    run: RunForTargetService;
  }): Promise<void> {
    const runForTargetService = async <TTarget extends TriggerTarget>(
      targetService: TriggerTargetService<TTarget>,
    ): Promise<void> => {
      if (isDefined(targetTypes) && !targetTypes.includes(targetService.type)) {
        return;
      }

      const [{ flatApplicationMaps }, triggers] = await Promise.all([
        this.workspaceCacheService.getOrRecompute(workspaceId, [
          'flatApplicationMaps',
        ]),
        targetService.findTriggers(workspaceId),
      ]);

      await run(
        targetService,
        triggers.flatMap((trigger) => {
          const application = findActiveFlatApplicationById(
            flatApplicationMaps,
            trigger.applicationId,
          );

          return isDefined(application) &&
            (targetService.isApplicationReady?.(application) ?? true)
            ? [{ trigger, application }]
            : [];
        }),
      );
    };

    const [failure, ...otherFailures] = (
      await Promise.allSettled([
        runForTargetService(this.logicFunctionTriggerTargetService),
        runForTargetService(this.agentTriggerTargetService),
        runForTargetService(this.workflowTriggerTargetWorkspaceService),
        runForTargetService(this.conversationTriggerTargetService),
      ])
    ).filter((result) => result.status === 'rejected');

    for (const otherFailure of otherFailures) {
      this.logger.warn(
        `Trigger dispatch in workspace ${workspaceId} also failed for a target: ${otherFailure.reason}`,
      );
    }

    if (isDefined(failure)) {
      throw failure.reason;
    }
  }
}
