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
import { getRecordEventToMatch } from 'src/engine/core-modules/trigger/utils/get-record-event-to-match.util';
import { isTriggerListeningToAppEventOccurrence } from 'src/engine/core-modules/trigger/utils/is-trigger-listening-to-app-event-occurrence.util';
import { isTriggerListeningToRecordEvent } from 'src/engine/core-modules/trigger/utils/is-trigger-listening-to-record-event.util';
import { matchAppEventOccurrenceCondition } from 'src/engine/core-modules/trigger/utils/match-app-event-occurrence-condition.util';
import { UserWorkspaceAuthContextService } from 'src/engine/core-modules/user-workspace/services/user-workspace-auth-context.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { ConversationTriggerTargetService } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/services/conversation-trigger-target.service';
import { AgentTriggerTargetService } from 'src/engine/metadata-modules/ai/ai-agent-trigger/services/agent-trigger-target.service';
import { type OccurrenceConnectedAccount } from 'src/engine/core-modules/trigger/types/occurrence-connected-account.type';
import { isConnectedAccountUsableByCaller } from 'src/engine/metadata-modules/connected-account/utils/is-connected-account-usable-by-caller.util';
import { EventTriggerAccessService } from 'src/engine/metadata-modules/event-metadata/services/event-trigger-access.service';
import { getEventTriggerRule } from 'src/engine/metadata-modules/event-metadata/utils/get-event-trigger-rule.util';
import { runOncePerAppEventOccurrence } from 'src/engine/metadata-modules/event-metadata/utils/run-once-per-app-event-occurrence.util';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { RecordEventPermissionsReadService } from 'src/engine/permissions/record-event-permissions-read.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { DatabaseEventTriggerConditionService } from 'src/engine/workspace-event-emitter/services/database-event-trigger-condition.service';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';
import { WorkflowTriggerTargetWorkspaceService } from 'src/modules/workflow/workflow-trigger/automated-trigger/workspace-services/workflow-trigger-target.workspace-service';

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
    private readonly eventTriggerAccessService: EventTriggerAccessService,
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
    targetTypes: TriggerTargetType[];
    dispatchId?: string;
  }): Promise<void> {
    const { workspaceId } = workspaceEventBatch;
    const recordEvent = getRecordEventToMatch(workspaceEventBatch);

    await this.runForEachTargetService({
      workspaceId,
      targetTypes,
      run: async (targetService, triggers) => {
        const listeningTriggers = triggers.flatMap(
          ({ trigger, application }) =>
            trigger.type === 'DATABASE_EVENT' &&
            isTriggerListeningToRecordEvent({ trigger, recordEvent })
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
    const { isOpenToEveryApplication } = getEventTriggerRule(
      eventUniversalIdentifier,
    );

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
                isOpenToEveryApplication ||
                targetService.canListenToOtherApplications,
            }) &&
            this.isAppEventOccurrenceMatchingCondition({
              trigger,
              occurrence,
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
              eventUniversalIdentifier,
              connectedAccount,
            }))
          ) {
            continue;
          }

          const runId = `appEvent.${workspaceId}.${occurrence.id}.${trigger.universalIdentifier}`;

          await runOncePerAppEventOccurrence({
            cacheStorage: this.cacheStorage,
            claimKey: `app-event-run:${targetService.type}:${eventUniversalIdentifier}:${runId}`,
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

  async enqueueDueCronTriggerDispatches(): Promise<void> {
    const firedAt = new Date().toISOString();
    const workspaceIds = await this.findActiveWorkspaceIdsHavingCronTriggers();

    if (workspaceIds.length === 0) {
      return;
    }

    await this.triggerQueueService.bulkAdd<DispatchWorkspaceCronTriggersJobData>(
      DISPATCH_WORKSPACE_CRON_TRIGGERS_JOB_NAME,
      workspaceIds.map((workspaceId) => ({
        data: { workspaceId, firedAt },
        workspaceId,
        isWorkspaceJob: true,
      })),
    );
  }

  async dispatchDueCronTriggers({
    workspaceId,
    firedAt,
  }: {
    workspaceId: string;
    firedAt: Date;
  }): Promise<void> {
    await this.runForEachTargetService({
      workspaceId,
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
    const workspacesHavingCronTriggers = await this.workspaceRepository.query<
      { id: string }[]
    >(
      `SELECT DISTINCT "trigger"."workspaceId" AS id
      FROM "core"."trigger" "trigger"
      WHERE "trigger".type IN ('CRON', 'ONCE') AND "trigger"."isActive"`,
    );

    if (workspacesHavingCronTriggers.length === 0) {
      return [];
    }

    const activeWorkspaces = await this.workspaceRepository.find({
      select: { id: true },
      where: {
        id: In(workspacesHavingCronTriggers.map(({ id }) => id)),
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
              triggerUniversalIdentifier: trigger.universalIdentifier,
              spreadMs,
            })
          : 0;

        const shouldDispatch =
          await this.cronTriggerDeduplicationService.shouldDispatch(
            `trigger-cron:${workspaceId}:${trigger.universalIdentifier}`,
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

      const { events, conditionErrorMessage } =
        await this.databaseEventTriggerConditionService.filterMatchingEvents({
          workspaceId,
          objectMetadata,
          events: readableEventsByActor.get(actorKey) ?? [],
          eventName,
          watchedFieldMetadataIds: trigger.settings.watchedFieldMetadataIds,
          conditionTree: trigger.settings.conditionTree,
          application,
          agentId,
          memberAuthContext,
        });

      if (isDefined(conditionErrorMessage)) {
        this.logger.warn(
          `Condition of trigger ${trigger.universalIdentifier} in workspace ${workspaceId} failed to evaluate: ${conditionErrorMessage}`,
        );
      }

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
    eventUniversalIdentifier,
    connectedAccount,
  }: {
    member: TriggerActingMember & { workspaceId: string };
    emittingApplicationId: string;
    eventUniversalIdentifier: string;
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
      (await this.eventTriggerAccessService.canListenToEvent({
        eventUniversalIdentifier,
        authContext,
      })) &&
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
