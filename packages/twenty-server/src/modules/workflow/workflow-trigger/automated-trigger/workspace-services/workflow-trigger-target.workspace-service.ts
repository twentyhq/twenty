import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { type TriggerTargetService } from 'src/engine/core-modules/trigger/types/trigger-target-service.type';
import { type WorkflowTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { CoreWorkflowTriggerService } from 'src/engine/core-modules/workflow/services/core-workflow-trigger.service';
import { runOncePerAppEventOccurrence } from 'src/engine/metadata-modules/event-metadata/utils/run-once-per-app-event-occurrence.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkflowRecordEventRelationEnricherWorkspaceService } from 'src/modules/workflow/workflow-trigger/automated-trigger/workspace-services/workflow-record-event-relation-enricher.workspace-service';
import { collectWorkflowTriggers } from 'src/modules/workflow/workflow-trigger/utils/collect-workflow-triggers.util';
import { WorkflowTriggerDispatchWorkspaceService } from 'src/modules/workflow/workflow-trigger/workspace-services/workflow-trigger-dispatch.workspace-service';

type WorkflowTriggerTargetContract =
  TriggerTargetService<WorkflowTriggerTarget>;

const RETRY_LIMIT = 3;

@Injectable()
export class WorkflowTriggerTargetWorkspaceService implements WorkflowTriggerTargetContract {
  readonly type = 'WORKFLOW';

  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workflowTriggerDispatchWorkspaceService: WorkflowTriggerDispatchWorkspaceService,
    private readonly workflowRecordEventRelationEnricherWorkspaceService: WorkflowRecordEventRelationEnricherWorkspaceService,
    private readonly coreWorkflowTriggerService: CoreWorkflowTriggerService,
    private readonly applicationService: ApplicationService,
    private readonly coreEntityCacheService: CoreEntityCacheService,
    @InjectCacheStorage(CacheStorageNamespace.EngineWorkspace)
    private readonly cacheStorage: CacheStorageService,
  ) {}

  // Workflows have no trigger rows yet, so every active cron trigger of theirs is outside them
  findWorkspaceIdsHavingCronTriggersOutsideTriggerRows: WorkflowTriggerTargetContract['findWorkspaceIdsHavingCronTriggersOutsideTriggerRows'] =
    () =>
      this.coreWorkflowTriggerService.findWorkspaceIdsHavingActiveCronTrigger();

  // An application has no version until its install completes
  isApplicationReady: WorkflowTriggerTargetContract['isApplicationReady'] = (
    application,
  ) => isDefined(application.version);

  findTriggers: WorkflowTriggerTargetContract['findTriggers'] = async (
    workspaceId,
  ) => {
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
    async ({ workspaceEventBatch: { workspaceId }, matches }) => {
      await this.workflowTriggerDispatchWorkspaceService.enqueueTriggersOrFailRuns(
        {
          jobs: matches.flatMap(({ trigger, application, events }) =>
            events.map((event) => ({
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
            })),
          ),
          jobSettings: { retryLimit: RETRY_LIMIT },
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

  // An event tied to a connection only reaches another application's workflow that names it
  isListeningToAppEventEmitter: WorkflowTriggerTargetContract['isListeningToAppEventEmitter'] =
    ({ trigger, emittingApplicationId, connectedAccountId }) =>
      !isDefined(connectedAccountId) ||
      trigger.applicationId === emittingApplicationId ||
      trigger.settings.connectedAccountId === connectedAccountId;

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
