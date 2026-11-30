import { Injectable, Logger } from '@nestjs/common';

import {
  ObjectRecordEvent,
  type ObjectRecordCreateEvent,
  type ObjectRecordDeleteEvent,
  type ObjectRecordDestroyEvent,
  type ObjectRecordUpdateEvent,
  type ObjectRecordUpsertEvent,
} from 'twenty-shared/database-events';
import { type ObjectRecord } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { TRIGGER_STEP_ID } from 'twenty-shared/workflow';
import { In } from 'typeorm';

import { OnDatabaseBatchEvent } from 'src/engine/workspace-event-emitter/decorators/on-database-batch-event.decorator';
import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { buildFieldMapsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/build-field-maps-from-flat-object-metadata.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { RecordEventPermissionsReadService } from 'src/engine/permissions/record-event-permissions-read.service';
import { addQueryTimeFormulaValuesToEvents } from 'src/engine/metadata-modules/formula-field/utils/add-query-time-formula-values-to-events.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';
import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { findActiveFlatApplicationById } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-id.util';
import { isApplicationInstallPending } from 'src/engine/core-modules/application/utils/is-application-install-pending.util';
import { isCachedDatabaseEventTrigger } from 'src/engine/core-modules/workflow/utils/cached-workflow-automated-trigger.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';
import { buildApplicationQueueJobScope } from 'src/engine/core-modules/application/utils/build-application-queue-job-scope.util';
import { filterEventsByUpdatedFields } from 'src/engine/workspace-event-emitter/utils/filter-events-by-updated-fields.util';
import { isDatabaseEventTriggerListeningToEvent } from 'src/engine/workspace-event-emitter/utils/is-database-event-trigger-listening-to-event.util';
import { WorkflowMetadataReadService } from 'src/modules/workflow/common/workspace-services/workflow-metadata-read.workspace-service';
import { evaluateStepFilters } from 'src/modules/workflow/workflow-executor/workflow-actions/filter/utils/evaluate-step-filters.util';
import {
  type AutomatedTriggerSettings,
  type BaseDatabaseEventTriggerSettings,
} from 'src/modules/workflow/workflow-trigger/automated-trigger/constants/automated-trigger-settings';
import { WorkflowTriggerDispatchWorkspaceService } from 'src/modules/workflow/workflow-trigger/workspace-services/workflow-trigger-dispatch.workspace-service';

type DatabaseEventTriggerListener = {
  workflowId: string;
  coreWorkflowVersionId: string;
  applicationId: string;
  settings: AutomatedTriggerSettings;
};

type TriggerEvaluationArgs = {
  eventPayload: ObjectRecordEvent;
  eventListener: DatabaseEventTriggerListener;
};

@Injectable()
export class WorkflowDatabaseEventTriggerListener {
  private readonly logger = new Logger(
    WorkflowDatabaseEventTriggerListener.name,
  );

  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly workflowTriggerDispatchWorkspaceService: WorkflowTriggerDispatchWorkspaceService,
    private readonly workflowMetadataReadService: WorkflowMetadataReadService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly recordEventPermissionsReadService: RecordEventPermissionsReadService,
    private readonly applicationService: ApplicationService,
    private readonly coreEntityCacheService: CoreEntityCacheService,
  ) {}

  @OnDatabaseBatchEvent('*', DatabaseEventAction.CREATED)
  async handleObjectRecordCreateEvent(
    payload: WorkspaceEventBatch<ObjectRecordCreateEvent>,
  ) {
    if (await this.shouldIgnoreEvent(payload)) {
      return;
    }

    await this.handleEvent({
      payload,
      enrichPayload: (payloadToEnrich) =>
        this.enrichCreatedEvent(payloadToEnrich),
    });
  }

  @OnDatabaseBatchEvent('*', DatabaseEventAction.UPDATED)
  async handleObjectRecordUpdateEvent(
    payload: WorkspaceEventBatch<ObjectRecordUpdateEvent>,
  ) {
    if (await this.shouldIgnoreEvent(payload)) {
      return;
    }

    await this.handleEvent({
      payload,
      enrichPayload: (payloadToEnrich) =>
        this.enrichUpdatedEvent(payloadToEnrich),
    });
  }

  @OnDatabaseBatchEvent('*', DatabaseEventAction.DELETED)
  async handleObjectRecordDeleteEvent(
    payload: WorkspaceEventBatch<ObjectRecordDeleteEvent>,
  ) {
    if (await this.shouldIgnoreEvent(payload)) {
      return;
    }

    await this.handleEvent({
      payload,
      enrichPayload: (payloadToEnrich) =>
        this.enrichDeletedEvent(payloadToEnrich),
    });
  }

  @OnDatabaseBatchEvent('*', DatabaseEventAction.DESTROYED)
  async handleObjectRecordDestroyEvent(
    payload: WorkspaceEventBatch<ObjectRecordDestroyEvent>,
  ) {
    if (await this.shouldIgnoreEvent(payload)) {
      return;
    }

    await this.handleEvent({
      payload,
      enrichPayload: (payloadToEnrich) =>
        this.enrichDestroyedEvent(payloadToEnrich),
    });
  }

  @OnDatabaseBatchEvent('*', DatabaseEventAction.UPSERTED)
  async handleObjectRecordUpsertEvent(
    payload: WorkspaceEventBatch<ObjectRecordUpsertEvent>,
  ) {
    if (await this.shouldIgnoreEvent(payload)) {
      return;
    }

    await this.handleEvent({
      payload,
      enrichPayload: (payloadToEnrich) =>
        this.enrichUpsertedEvent(payloadToEnrich),
    });
  }

  private async enrichUpsertedEvent(
    payload: WorkspaceEventBatch<ObjectRecordUpsertEvent>,
  ) {
    const { flatObjectMetadata, flatFieldMetadataMaps } =
      await this.workflowMetadataReadService.getObjectMetadataInfo(
        payload.objectMetadata.nameSingular,
        payload.workspaceId,
      );

    await this.enrichEventsWithQueryTimeFormulas({
      payload,
      flatObjectMetadata,
      flatFieldMetadataMaps,
    });
  }

  private async enrichCreatedEvent(
    payload: WorkspaceEventBatch<ObjectRecordCreateEvent>,
  ) {
    const workspaceId = payload.workspaceId;
    const {
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    } = await this.workflowMetadataReadService.getObjectMetadataInfo(
      payload.objectMetadata.nameSingular,
      workspaceId,
    );

    await this.enrichEventsWithQueryTimeFormulas({
      payload,
      flatObjectMetadata,
      flatFieldMetadataMaps,
    });
    await this.enrichRecordsWithRelations({
      records: payload.events.map((event) => event.properties.after),
      workspaceId,
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    });
  }

  private async enrichUpdatedEvent(
    payload: WorkspaceEventBatch<ObjectRecordUpdateEvent>,
  ) {
    const workspaceId = payload.workspaceId;
    const {
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    } = await this.workflowMetadataReadService.getObjectMetadataInfo(
      payload.objectMetadata.nameSingular,
      workspaceId,
    );

    await this.enrichEventsWithQueryTimeFormulas({
      payload,
      flatObjectMetadata,
      flatFieldMetadataMaps,
    });
    await this.enrichRecordsWithRelations({
      records: payload.events.map((event) => event.properties.before),
      workspaceId,
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    });
    await this.enrichRecordsWithRelations({
      records: payload.events.map((event) => event.properties.after),
      workspaceId,
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    });
  }

  private async enrichDeletedEvent(
    payload: WorkspaceEventBatch<ObjectRecordDeleteEvent>,
  ) {
    const workspaceId = payload.workspaceId;
    const {
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    } = await this.workflowMetadataReadService.getObjectMetadataInfo(
      payload.objectMetadata.nameSingular,
      workspaceId,
    );

    await this.enrichRecordsWithRelations({
      records: payload.events.map((event) => event.properties.before),
      workspaceId,
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    });
  }

  private async enrichDestroyedEvent(
    payload: WorkspaceEventBatch<ObjectRecordDestroyEvent>,
  ) {
    const workspaceId = payload.workspaceId;
    const {
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    } = await this.workflowMetadataReadService.getObjectMetadataInfo(
      payload.objectMetadata.nameSingular,
      workspaceId,
    );

    await this.enrichRecordsWithRelations({
      records: payload.events.map((event) => event.properties.before),
      workspaceId,
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    });
  }

  // Only the record as it is now: its previous formula values cannot be computed once it is written
  private async enrichEventsWithQueryTimeFormulas<
    TEvent extends ObjectRecordEvent,
  >({
    payload,
    flatObjectMetadata,
    flatFieldMetadataMaps,
  }: {
    payload: WorkspaceEventBatch<TEvent>;
    flatObjectMetadata: FlatObjectMetadata;
    flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
  }) {
    payload.events = await this.workspaceOrmManager.executeInWorkspaceContext(
      () =>
        addQueryTimeFormulaValuesToEvents({
          events: payload.events,
          repository:
            this.workspaceOrmManager.getRepositoryWithoutPermissionChecks(
              flatObjectMetadata.nameSingular,
            ),
          flatObjectMetadata,
          flatFieldMetadataMaps,
        }),
      buildSystemAuthContext(payload.workspaceId),
    );
  }

  private async enrichRecordsWithRelations({
    records,
    workspaceId,
    flatObjectMetadata,
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
  }: {
    records: Partial<ObjectRecord>[];
    workspaceId: string;
    flatObjectMetadata: FlatObjectMetadata;
    flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
    flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
  }) {
    const authContext = buildSystemAuthContext(workspaceId);

    await this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const { fieldIdByJoinColumnName } = buildFieldMapsFromFlatObjectMetadata(
        flatFieldMetadataMaps,
        flatObjectMetadata,
      );

      for (const [joinColumnName, joinFieldId] of Object.entries(
        fieldIdByJoinColumnName,
      )) {
        const joinField = findFlatEntityByIdInFlatEntityMapsOrThrow({
          flatEntityMaps: flatFieldMetadataMaps,
          flatEntityId: joinFieldId,
        });

        const joinRecordIds = records
          .map((record) => record[joinColumnName])
          .filter(isDefined);

        if (joinRecordIds.length === 0) {
          continue;
        }

        const relatedObjectMetadataId =
          joinField.relationTargetObjectMetadataId;

        if (!isDefined(relatedObjectMetadataId)) {
          continue;
        }

        const relatedObjectMetadataNameSingular =
          findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: relatedObjectMetadataId,
            flatEntityMaps: flatObjectMetadataMaps,
          })?.nameSingular;

        if (!isDefined(relatedObjectMetadataNameSingular)) {
          continue;
        }

        const relatedObjectRepository =
          this.workspaceOrmManager.getRepositoryWithoutPermissionChecks(
            relatedObjectMetadataNameSingular,
          );

        const relatedRecords = await relatedObjectRepository.find({
          where: { id: In(joinRecordIds) },
        });

        for (const record of records) {
          record[joinField.name] = relatedRecords.find(
            (relatedRecord) => relatedRecord.id === record[joinColumnName],
          );
        }
      }
    }, authContext);
  }

  private async shouldIgnoreEvent(
    payload: WorkspaceEventBatch<ObjectRecordEvent>,
  ) {
    const workspaceId = payload.workspaceId;
    const databaseEventName = payload.name;

    if (!workspaceId || !databaseEventName) {
      this.logger.error(
        `Missing workspaceId or eventName in payload ${JSON.stringify(
          payload,
        )}`,
      );

      return true;
    }

    return false;
  }

  private async handleEvent<TEvent extends ObjectRecordEvent>({
    payload,
    enrichPayload,
  }: {
    payload: WorkspaceEventBatch<TEvent>;
    enrichPayload?: (payload: WorkspaceEventBatch<TEvent>) => Promise<void>;
  }) {
    const workspaceId = payload.workspaceId;
    const databaseEventName = payload.name;

    const { eventListeners, flatApplicationMaps } =
      await this.getDatabaseEventListeners(workspaceId, databaseEventName);

    if (eventListeners.length === 0) {
      return;
    }

    const workspace = await this.coreEntityCacheService.get(
      'workspaceEntity',
      workspaceId,
    );

    if (!isDefined(workspace)) {
      return;
    }

    const { twentyStandardFlatApplication, workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspace },
      );

    const standardAndCustomApplicationIds = new Set([
      twentyStandardFlatApplication.id,
      workspaceCustomFlatApplication.id,
    ]);

    const enrichedPayload = eventListeners.some(({ applicationId }) =>
      standardAndCustomApplicationIds.has(applicationId),
    )
      ? await this.buildEnrichedPayload({ payload, enrichPayload })
      : payload;

    const readableEventsByApplicationId = new Map<
      string,
      ObjectRecordEvent[]
    >();

    for (const eventListener of eventListeners) {
      const { applicationId } = eventListener;

      if (!readableEventsByApplicationId.has(applicationId)) {
        readableEventsByApplicationId.set(
          applicationId,
          await this.resolveReadableEvents({
            workspaceEventBatch: standardAndCustomApplicationIds.has(
              applicationId,
            )
              ? enrichedPayload
              : payload,
            applicationId,
          }),
        );
      }

      const eventsWithWatchedFields = filterEventsByUpdatedFields({
        events: readableEventsByApplicationId.get(applicationId) ?? [],
        eventName: databaseEventName,
        watchedFields:
          'fields' in eventListener.settings
            ? eventListener.settings.fields
            : undefined,
      });

      for (const eventPayload of eventsWithWatchedFields) {
        if (this.eventMatchesRecordFilter({ eventPayload, eventListener })) {
          await this.workflowTriggerDispatchWorkspaceService.enqueueTriggerOrFailRun(
            {
              jobData: {
                workspaceId,
                workflowId: eventListener.workflowId,
                coreWorkflowVersionId: eventListener.coreWorkflowVersionId,
                payload: eventPayload,
              },
              jobOptions: {
                retryLimit: 3,
                ...buildApplicationQueueJobScope({
                  workspaceId,
                  applicationId,
                  flatApplicationMaps,
                }),
              },
            },
          );
        }
      }
    }
  }

  private async getDatabaseEventListeners(
    workspaceId: string,
    databaseEventName: string,
  ): Promise<{
    eventListeners: DatabaseEventTriggerListener[];
    flatApplicationMaps: FlatApplicationCacheMaps;
  }> {
    const { workflowAutomatedTriggerMaps, flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'workflowAutomatedTriggerMaps',
        'flatApplicationMaps',
      ]);

    const eventListeners = Object.values(
      workflowAutomatedTriggerMaps.byWorkflowId,
    ).flatMap<DatabaseEventTriggerListener>((trigger) => {
      if (
        !isCachedDatabaseEventTrigger(trigger) ||
        !isDatabaseEventTriggerListeningToEvent({
          triggerEventName: trigger.settings.eventName,
          eventName: databaseEventName,
        }) ||
        isApplicationInstallPending(flatApplicationMaps, trigger.applicationId)
      ) {
        return [];
      }

      return [trigger];
    });

    return { eventListeners, flatApplicationMaps };
  }

  private async buildEnrichedPayload<TEvent extends ObjectRecordEvent>({
    payload,
    enrichPayload,
  }: {
    payload: WorkspaceEventBatch<TEvent>;
    enrichPayload?: (payload: WorkspaceEventBatch<TEvent>) => Promise<void>;
  }): Promise<WorkspaceEventBatch<TEvent>> {
    if (!isDefined(enrichPayload)) {
      return payload;
    }

    const enrichedPayload = structuredClone(payload);

    await enrichPayload(enrichedPayload);

    return enrichedPayload;
  }

  private async resolveReadableEvents({
    workspaceEventBatch,
    applicationId,
  }: {
    workspaceEventBatch: WorkspaceEventBatch<ObjectRecordEvent>;
    applicationId: string;
  }): Promise<ObjectRecordEvent[]> {
    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(
        workspaceEventBatch.workspaceId,
        ['flatApplicationMaps'],
      );

    const application = findActiveFlatApplicationById(
      flatApplicationMaps,
      applicationId,
    );

    if (!isDefined(application)) {
      return [];
    }

    return this.recordEventPermissionsReadService.filterReadableEvents({
      authContext: {
        type: 'application',
        workspace: { id: workspaceEventBatch.workspaceId },
        application,
      },
      eventBatch: workspaceEventBatch,
    });
  }

  private eventMatchesRecordFilter({
    eventPayload,
    eventListener,
  }: TriggerEvaluationArgs) {
    const { filter } =
      eventListener.settings as BaseDatabaseEventTriggerSettings;

    if (!isDefined(filter) || !isNonEmptyArray(filter.stepFilters)) {
      return true;
    }

    try {
      return evaluateStepFilters({
        stepFilters: filter.stepFilters,
        stepFilterGroups: filter.stepFilterGroups,
        context: { [TRIGGER_STEP_ID]: eventPayload },
      });
    } catch (error) {
      this.logger.error(
        `Failed to evaluate database-event trigger filter for workflow ${eventListener.workflowId}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );

      return false;
    }
  }
}
