import { Injectable, Logger } from '@nestjs/common';

import { type EventOccurrence } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { buildApplicationQueueJobScope } from 'src/engine/core-modules/application/utils/build-application-queue-job-scope.util';
import { isApplicationInstallPending } from 'src/engine/core-modules/application/utils/is-application-install-pending.util';
import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { isCachedAppEventTrigger } from 'src/engine/core-modules/workflow/utils/cached-workflow-automated-trigger.util';
import { runOncePerAppEventOccurrence } from 'src/engine/metadata-modules/event-metadata/utils/run-once-per-app-event-occurrence.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkflowConnectedAccountAccessService } from 'src/modules/workflow/common/services/workflow-connected-account-access.service';
import { type TriggerFilterSettings } from 'src/modules/workflow/workflow-trigger/automated-trigger/constants/automated-trigger-settings';
import { isTriggerPayloadMatchingFilter } from 'src/modules/workflow/workflow-trigger/utils/is-trigger-payload-matching-filter.util';
import { WorkflowTriggerDispatchWorkspaceService } from 'src/modules/workflow/workflow-trigger/workspace-services/workflow-trigger-dispatch.workspace-service';

@Injectable()
export class WorkflowAppEventTriggerWorkspaceService {
  private readonly logger = new Logger(
    WorkflowAppEventTriggerWorkspaceService.name,
  );

  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workflowTriggerDispatchWorkspaceService: WorkflowTriggerDispatchWorkspaceService,
    private readonly workflowConnectedAccountAccessService: WorkflowConnectedAccountAccessService,
    @InjectCacheStorage(CacheStorageNamespace.EngineWorkspace)
    private readonly cacheStorage: CacheStorageService,
  ) {}

  async triggerWorkflows({
    workspaceId,
    applicationId,
    eventUniversalIdentifier,
    occurrence,
    connectedAccountId,
  }: {
    workspaceId: string;
    applicationId: string;
    eventUniversalIdentifier: string;
    occurrence: EventOccurrence;
    connectedAccountId?: string;
  }): Promise<void> {
    const { workflowAutomatedTriggerMaps, flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'workflowAutomatedTriggerMaps',
        'flatApplicationMaps',
      ]);

    let isConnectedAccountUsable: Promise<boolean> | undefined;

    for (const trigger of Object.values(
      workflowAutomatedTriggerMaps.byWorkflowId,
    )) {
      if (
        !isCachedAppEventTrigger(trigger) ||
        trigger.settings.eventUniversalIdentifier !==
          eventUniversalIdentifier ||
        isApplicationInstallPending(
          flatApplicationMaps,
          trigger.applicationId,
        ) ||
        // Workflows of other applications only hear the connection they picked; the emitting app sees all of its own
        (isDefined(connectedAccountId) &&
          trigger.applicationId !== applicationId &&
          trigger.settings.connectedAccountId !== connectedAccountId) ||
        !this.occurrenceMatchesFilter({
          occurrence,
          filter: trigger.settings.filter,
          workflowId: trigger.workflowId,
        })
      ) {
        continue;
      }

      // The account may have been archived since activation
      if (
        isDefined(connectedAccountId) &&
        trigger.applicationId !== applicationId
      ) {
        isConnectedAccountUsable ??=
          this.workflowConnectedAccountAccessService.areConnectedAccountsUsable(
            {
              workspaceId,
              connectedAccountIds: [connectedAccountId],
              applicationId,
              userWorkspaceId: null,
              consentedConnectedAccountIds: [connectedAccountId],
            },
          );

        if (!(await isConnectedAccountUsable)) {
          continue;
        }
      }

      const runId = `appEvent.${occurrence.id}.${trigger.workflowId}`;
      const claimKey = `workflow-app-event-run:${workspaceId}:${runId}`;

      await runOncePerAppEventOccurrence({
        cacheStorage: this.cacheStorage,
        claimKey,
        enqueueRun: () =>
          this.workflowTriggerDispatchWorkspaceService.enqueueTriggerOrFailRun({
            jobData: {
              workspaceId,
              workflowId: trigger.workflowId,
              coreWorkflowVersionId: trigger.coreWorkflowVersionId,
              payload: occurrence,
            },
            jobOptions: {
              id: runId,
              doNotCheckDuplicatesBasedOnPrefix: true,
              retryLimit: 3,
              ...buildApplicationQueueJobScope({
                workspaceId,
                applicationId: trigger.applicationId,
                flatApplicationMaps,
              }),
            },
          }),
      });
    }
  }

  private occurrenceMatchesFilter({
    occurrence,
    filter,
    workflowId,
  }: {
    occurrence: EventOccurrence;
    filter: TriggerFilterSettings | undefined;
    workflowId: string;
  }): boolean {
    try {
      return isTriggerPayloadMatchingFilter({ filter, payload: occurrence });
    } catch (error) {
      this.logger.error(
        `Failed to evaluate app-event trigger filter for workflow ${workflowId}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );

      return false;
    }
  }
}
