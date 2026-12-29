import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { TriggerRowsReadinessService } from 'src/engine/core-modules/trigger/services/trigger-rows-readiness.service';
import { type TriggerTargetService } from 'src/engine/core-modules/trigger/types/trigger-target-service.type';
import { type WorkflowTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { CoreWorkflowTriggerService } from 'src/engine/core-modules/workflow/services/core-workflow-trigger.service';
import { runOncePerAppEventOccurrence } from 'src/engine/metadata-modules/event-metadata/utils/run-once-per-app-event-occurrence.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkflowRecordEventRelationEnricherWorkspaceService } from 'src/modules/workflow/workflow-trigger/automated-trigger/workspace-services/workflow-record-event-relation-enricher.workspace-service';
import { buildWorkflowRecordEventJobIds } from 'src/modules/workflow/workflow-trigger/utils/build-workflow-record-event-job-ids.util';
import { collectWorkflowTriggers } from 'src/modules/workflow/workflow-trigger/utils/collect-workflow-triggers.util';
import { findDispatchableWorkflowTriggers } from 'src/modules/workflow/workflow-trigger/utils/find-dispatchable-workflow-triggers.util';
import { WorkflowTriggerDispatchWorkspaceService } from 'src/modules/workflow/workflow-trigger/workspace-services/workflow-trigger-dispatch.workspace-service';

type WorkflowTriggerTargetContract =
  TriggerTargetService<WorkflowTriggerTarget>;

const RETRY_LIMIT = 3;

@Injectable()
export class WorkflowTriggerTargetWorkspaceService implements WorkflowTriggerTargetContract {
  readonly type = 'WORKFLOW';

  readonly canListenToOtherApplications = true;

  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workflowTriggerDispatchWorkspaceService: WorkflowTriggerDispatchWorkspaceService,
    private readonly workflowRecordEventRelationEnricherWorkspaceService: WorkflowRecordEventRelationEnricherWorkspaceService,
    private readonly coreWorkflowTriggerService: CoreWorkflowTriggerService,
    private readonly applicationService: ApplicationService,
    private readonly coreEntityCacheService: CoreEntityCacheService,
    @InjectCacheStorage(CacheStorageNamespace.EngineWorkspace)
    private readonly cacheStorage: CacheStorageService,
    private readonly triggerRowsReadinessService: TriggerRowsReadinessService,
  ) {}

  // TODO(@FelixMalfait): remove in 2.78 with the trigger rows fence
  findWorkspaceIdsHavingCronTriggersOutsideTriggerRows: WorkflowTriggerTargetContract['findWorkspaceIdsHavingCronTriggersOutsideTriggerRows'] =
    async () => {
      if (
        await this.triggerRowsReadinessService.areTriggerRowsReady('WORKFLOW')
      ) {
        return [];
      }

      return this.coreWorkflowTriggerService.findWorkspaceIdsHavingActiveCronTrigger();
    };

  // An application has no version until its install completes
  isApplicationReady: WorkflowTriggerTargetContract['isApplicationReady'] = (
    application,
  ) => isDefined(application.version);

  findTriggers: WorkflowTriggerTargetContract['findTriggers'] = async (
    workspaceId,
  ) => {
    // TODO(@FelixMalfait): remove in 2.78 with the trigger rows fence
    if (
      !(await this.triggerRowsReadinessService.areTriggerRowsReady('WORKFLOW'))
    ) {
      const {
        workflowAutomatedTriggerMaps,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
      } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'workflowAutomatedTriggerMaps',
        'flatObjectMetadataMaps',
        'flatFieldMetadataMaps',
      ]);

      return collectWorkflowTriggers({
        workflowAutomatedTriggerMaps,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
      });
    }

    const {
      flatTriggerMaps,
      flatWorkflowMaps,
      coreWorkflowVersionsByCoreWorkflowId,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatTriggerMaps',
      'flatWorkflowMaps',
      'coreWorkflowVersionsByCoreWorkflowId',
    ]);

    return findDispatchableWorkflowTriggers({
      flatTriggerMaps,
      flatWorkflowMaps,
      coreWorkflowVersionsByCoreWorkflowId,
    });
  };

  // Only standard and custom workflows read relations, so other applications keep the raw events
  prepareRecordEventBatch: WorkflowTriggerTargetContract['prepareRecordEventBatch'] =
    async ({ workspaceEventBatch, triggers }) => {
      const workspace = await this.coreEntityCacheService.get(
        'workspaceEntity',
        workspaceEventBatch.workspaceId,
      );

      if (!isDefined(workspace)) {
        return () => [];
      }

      const { twentyStandardFlatApplication, workspaceCustomFlatApplication } =
        await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
          { workspace },
        );
      const applicationIdsReadingRelations = new Set([
        twentyStandardFlatApplication.id,
        workspaceCustomFlatApplication.id,
      ]);

      if (
        !triggers.some(({ application }) =>
          applicationIdsReadingRelations.has(application.id),
        )
      ) {
        return () => workspaceEventBatch.events;
      }

      const { events: enrichedEvents } =
        await this.workflowRecordEventRelationEnricherWorkspaceService.enrich(
          workspaceEventBatch,
        );

      return ({ application }) =>
        applicationIdsReadingRelations.has(application.id)
          ? enrichedEvents
          : workspaceEventBatch.events;
    };

  enqueueRecordEventRuns: WorkflowTriggerTargetContract['enqueueRecordEventRuns'] =
    async ({ workspaceEventBatch: { workspaceId }, matches, dispatchId }) => {
      const runs = matches.flatMap(({ trigger, application, events }) =>
        events.map((event) => ({ trigger, application, event })),
      );
      // A dispatch that is retried adds its runs under the ids they already have, so none starts twice
      const jobIds = isDefined(dispatchId)
        ? buildWorkflowRecordEventJobIds({
            dispatchId,
            runs: runs.map(({ trigger, event }) => ({
              workflowId: trigger.target.workflowId,
              recordId: event.recordId,
            })),
          })
        : [];

      await this.workflowTriggerDispatchWorkspaceService.enqueueTriggersOrFailRuns(
        {
          jobs: runs.map(({ trigger, application, event }, index) => ({
            jobData: {
              workspaceId,
              workflowId: trigger.target.workflowId,
              coreWorkflowVersionId: trigger.target.coreWorkflowVersionId,
              payload: event,
            },
            jobScope: {
              workspaceId,
              applicationUniversalIdentifier: application.universalIdentifier,
            },
            jobId: jobIds[index],
          })),
          jobSettings: {
            retryLimit: RETRY_LIMIT,
            doNotCheckDuplicatesBasedOnPrefix: true,
          },
        },
      );
    };

  getCronSpreadIdentifier: WorkflowTriggerTargetContract['getCronSpreadIdentifier'] =
    (trigger) => trigger.target.workflowId;

  // Keyed on the workspace-schema id where a workflow still has one, as workers of 2.76 do
  resolveCronDeduplicationKey: WorkflowTriggerTargetContract['resolveCronDeduplicationKey'] =
    async ({ workspaceId, trigger }) => {
      const { workflowId } = trigger.target;
      const coreWorkflow =
        await this.coreWorkflowTriggerService.findCoreWorkflowByIdOrWorkspaceWorkflowId(
          { workspaceId, workflowId },
        );

      return `workflow-cron:${workspaceId}:${coreWorkflow?.workspaceWorkflowId ?? workflowId}`;
    };

  enqueueCronRun: WorkflowTriggerTargetContract['enqueueCronRun'] = async ({
    trigger,
    application,
    workspaceId,
  }) => {
    await this.workflowTriggerDispatchWorkspaceService.enqueueTriggerOrFailRun({
      jobData: {
        workspaceId,
        workflowId: trigger.target.workflowId,
        coreWorkflowVersionId: trigger.target.coreWorkflowVersionId,
        payload: {},
      },
      jobOptions: {
        retryLimit: RETRY_LIMIT,
        workspaceId,
        applicationUniversalIdentifier: application.universalIdentifier,
      },
    });
  };

  enqueueAppEventRuns: WorkflowTriggerTargetContract['enqueueAppEventRuns'] =
    async ({ workspaceId, occurrence, triggers }) => {
      for (const { trigger, application } of triggers) {
        const { workflowId, coreWorkflowVersionId } = trigger.target;
        const runId = `appEvent.${occurrence.id}.${workflowId}`;

        await runOncePerAppEventOccurrence({
          cacheStorage: this.cacheStorage,
          claimKey: `workflow-app-event-run:${workspaceId}:${runId}`,
          enqueueRun: () =>
            this.workflowTriggerDispatchWorkspaceService.enqueueTriggerOrFailRun(
              {
                jobData: {
                  workspaceId,
                  workflowId,
                  coreWorkflowVersionId,
                  payload: occurrence,
                },
                jobOptions: {
                  id: runId,
                  doNotCheckDuplicatesBasedOnPrefix: true,
                  retryLimit: RETRY_LIMIT,
                  workspaceId,
                  applicationUniversalIdentifier:
                    application.universalIdentifier,
                },
              },
            ),
        });
      }
    };
}
