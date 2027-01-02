import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type TriggerTargetService } from 'src/engine/core-modules/trigger/types/trigger-target-service.type';
import { type WorkflowTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkflowRecordEventRelationEnricherWorkspaceService } from 'src/modules/workflow/workflow-trigger/automated-trigger/workspace-services/workflow-record-event-relation-enricher.workspace-service';
import { buildWorkflowRecordEventJobIds } from 'src/modules/workflow/workflow-trigger/utils/build-workflow-record-event-job-ids.util';
import { findDispatchableTriggers } from 'src/engine/core-modules/trigger/utils/find-dispatchable-triggers.util';
import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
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
    private readonly applicationService: ApplicationService,
    private readonly coreEntityCacheService: CoreEntityCacheService,
  ) {}

  // An application has no version until its install completes
  isApplicationReady: WorkflowTriggerTargetContract['isApplicationReady'] = (
    application,
  ) => isDefined(application.version);

  findTriggers: WorkflowTriggerTargetContract['findTriggers'] = async (
    workspaceId,
  ) => {
    const {
      flatTriggerMaps,
      flatWorkflowMaps,
      coreWorkflowVersionsByCoreWorkflowId,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatTriggerMaps',
      'flatWorkflowMaps',
      'coreWorkflowVersionsByCoreWorkflowId',
    ]);

    return findDispatchableTriggers({
      flatTriggerMaps,
      findTarget: ({ workflowId }) => {
        const flatWorkflow = findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: workflowId ?? undefined,
          flatEntityMaps: flatWorkflowMaps,
        });

        if (!isDefined(flatWorkflow)) {
          return undefined;
        }

        const activeFlatWorkflowVersion = coreWorkflowVersionsByCoreWorkflowId[
          flatWorkflow.id
        ]?.flatWorkflowVersionsInCreationOrder.find(
          ({ status }) => status === WorkflowVersionStatus.ACTIVE,
        );

        return isDefined(activeFlatWorkflowVersion)
          ? {
              type: 'WORKFLOW' as const,
              workflowId: flatWorkflow.id,
              coreWorkflowVersionId: activeFlatWorkflowVersion.id,
            }
          : undefined;
      },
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
              triggerUniversalIdentifier: trigger.universalIdentifier,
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

  enqueueAppEventRun: WorkflowTriggerTargetContract['enqueueAppEventRun'] = ({
    workspaceId,
    trigger: {
      target: { workflowId, coreWorkflowVersionId },
    },
    application,
    occurrence,
    runId,
  }) =>
    this.workflowTriggerDispatchWorkspaceService.enqueueTriggerOrFailRun({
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
        applicationUniversalIdentifier: application.universalIdentifier,
      },
    });
}
