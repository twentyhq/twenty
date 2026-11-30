import { Injectable } from '@nestjs/common';

import { type EventOccurrence } from 'twenty-shared/application';

import { buildApplicationQueueJobScope } from 'src/engine/core-modules/application/utils/build-application-queue-job-scope.util';
import { isApplicationInstallPending } from 'src/engine/core-modules/application/utils/is-application-install-pending.util';
import { isCachedAppEventTrigger } from 'src/engine/core-modules/workflow/utils/cached-workflow-automated-trigger.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkflowTriggerDispatchWorkspaceService } from 'src/modules/workflow/workflow-trigger/workspace-services/workflow-trigger-dispatch.workspace-service';

@Injectable()
export class WorkflowAppEventTriggerWorkspaceService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workflowTriggerDispatchWorkspaceService: WorkflowTriggerDispatchWorkspaceService,
  ) {}

  async triggerWorkflows({
    workspaceId,
    eventUniversalIdentifier,
    occurrence,
  }: {
    workspaceId: string;
    eventUniversalIdentifier: string;
    occurrence: EventOccurrence;
  }): Promise<void> {
    const { workflowAutomatedTriggerMaps, flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'workflowAutomatedTriggerMaps',
        'flatApplicationMaps',
      ]);

    for (const trigger of Object.values(
      workflowAutomatedTriggerMaps.byWorkflowId,
    )) {
      if (
        !isCachedAppEventTrigger(trigger) ||
        trigger.settings.eventUniversalIdentifier !==
          eventUniversalIdentifier ||
        isApplicationInstallPending(flatApplicationMaps, trigger.applicationId)
      ) {
        continue;
      }

      await this.workflowTriggerDispatchWorkspaceService.enqueueTriggerOrFailRun(
        {
          jobData: {
            workspaceId,
            workflowId: trigger.workflowId,
            coreWorkflowVersionId: trigger.coreWorkflowVersionId,
            payload: occurrence,
          },
          jobOptions: {
            id: `appEvent.${occurrence.id}.${trigger.workflowId}`,
            doNotCheckDuplicatesBasedOnPrefix: true,
            retryLimit: 3,
            ...buildApplicationQueueJobScope({
              workspaceId,
              applicationId: trigger.applicationId,
              flatApplicationMaps,
            }),
          },
        },
      );
    }
  }
}
