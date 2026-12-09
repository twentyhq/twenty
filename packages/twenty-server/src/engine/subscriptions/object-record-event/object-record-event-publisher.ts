import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { Injectable, Logger } from '@nestjs/common';
import { Any } from 'typeorm';

import { QUERY_MAX_RECORDS_FROM_RELATION } from 'twenty-shared/constants';
import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import {
  Nullable,
  ObjectRecord,
  type RecordGqlOperationSignature,
} from 'twenty-shared/types';
import {
  isDefined,
  isQueryTimeFormulaFieldMetadata,
  isRecordGqlOperationSignature,
} from 'twenty-shared/utils';
import { computeCompositeFieldColumnNames } from 'src/engine/metadata-modules/field-metadata/utils/compute-composite-field-column-names.util';
import { getRootFilterFieldNames } from 'src/engine/record-filter/utils/get-root-filter-field-names.util';
import { findFlatFieldMetadataByName } from 'src/engine/metadata-modules/flat-field-metadata/utils/find-flat-field-metadata-by-name.util';

import { ProcessNestedRelationsHelper } from 'src/engine/api/common/common-nested-relations-processor/process-nested-relations.helper';
import { CommonSelectFieldsBuilder } from 'src/engine/api/common/common-select-fields/common-select-fields-builder';
import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { CommonQueryParser } from 'src/engine/api/common/common-query-parsers/common-query.parser';
import { AuthException } from 'src/engine/core-modules/auth/auth.exception';
import { type SerializableAuthContext } from 'src/engine/core-modules/auth/types/serializable-auth-context.type';
import { type FlatWorkspaceMemberMaps } from 'src/engine/core-modules/user/types/flat-workspace-member-maps.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadataOptionMaps } from 'src/engine/metadata-modules/flat-field-metadata-option/types/flat-field-metadata-option-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { RecordEventPermissionsReadService } from 'src/engine/permissions/record-event-permissions-read.service';
import { EventStreamService } from 'src/engine/subscriptions/event-stream.service';
import { SubscriptionService } from 'src/engine/subscriptions/subscription.service';
import {
  type EventStreamData,
  type RecordOrMetadataGqlOperationSignature,
} from 'src/engine/subscriptions/types/event-stream-data.type';
import { type EventStreamPayload } from 'src/engine/subscriptions/types/event-stream-payload.type';
import { ObjectRecordSubscriptionEvent } from 'src/engine/subscriptions/types/object-record-subscription-event.type';
import { isRecordMatchingFilter } from 'src/engine/permissions/utils/is-record-matching-filter.util';
import { UserWorkspaceAuthContextService } from 'src/engine/core-modules/user-workspace/services/user-workspace-auth-context.service';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { type PermissionsAuthContext } from 'src/engine/permissions/principal/types/permissions-auth-context.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';
import { parseEventNameOrThrow } from 'src/engine/workspace-event-emitter/utils/parse-event-name';

type StreamPermissionsContext = {
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
  flatFieldMetadataOptionMaps: FlatFieldMetadataOptionMaps;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
};

@Injectable()
export class ObjectRecordEventPublisher {
  private readonly logger = new Logger(ObjectRecordEventPublisher.name);

  constructor(
    private readonly subscriptionService: SubscriptionService,
    private readonly eventStreamService: EventStreamService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly processNestedRelationsHelper: ProcessNestedRelationsHelper,
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly commonSelectFieldsBuilder: CommonSelectFieldsBuilder,
    private readonly recordEventPermissionsReadService: RecordEventPermissionsReadService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly userWorkspaceAuthContextService: UserWorkspaceAuthContextService,
  ) {}

  async publish(
    eventBatch: WorkspaceEventBatch<ObjectRecordEvent>,
  ): Promise<void> {
    const workspaceId = eventBatch.workspaceId;

    const activeStreamIds =
      await this.eventStreamService.getActiveStreamIds(workspaceId);

    if (activeStreamIds.length === 0) {
      return;
    }

    const streamsData = await this.eventStreamService.getStreamsData(
      workspaceId,
      activeStreamIds,
    );

    const { permissionsContext, flatWorkspaceMemberMaps } =
      await this.fetchObjectRecordStreamContext(workspaceId);

    const workspaceMemberIdByUserId = this.buildWorkspaceMemberIdByUserId(
      flatWorkspaceMemberMaps,
    );

    const streamIdsToRemove: string[] = [];
    const subscriberAuthContexts = new Map<
      string,
      Promise<WorkspaceAuthContext>
    >();

    for (const [streamChannelId, streamData] of streamsData) {
      if (!isDefined(streamData)) {
        streamIdsToRemove.push(streamChannelId);
        continue;
      }

      if (Object.keys(streamData.queries).length === 0) {
        continue;
      }

      await this.processObjectRecordStreamEvents({
        streamChannelId,
        streamData,
        workspaceEventBatch: eventBatch,
        permissionsContext,
        workspaceMemberIdByUserId,
        subscriberAuthContexts,
      });
    }

    await this.eventStreamService.removeFromActiveStreams(
      workspaceId,
      streamIdsToRemove,
    );
  }

  private async fetchObjectRecordStreamContext(workspaceId: string) {
    const permissionsContext = await this.fetchPermissionsContext(workspaceId);
    const { flatWorkspaceMemberMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkspaceMemberMaps',
      ]);

    return { permissionsContext, flatWorkspaceMemberMaps };
  }

  private async processObjectRecordStreamEvents({
    streamChannelId,
    streamData,
    workspaceEventBatch,
    permissionsContext,
    workspaceMemberIdByUserId,
    subscriberAuthContexts,
  }: {
    streamChannelId: string;
    streamData: EventStreamData;
    workspaceEventBatch: WorkspaceEventBatch<ObjectRecordEvent>;
    permissionsContext: StreamPermissionsContext;
    workspaceMemberIdByUserId: Map<string, string>;
    subscriberAuthContexts: Map<string, Promise<WorkspaceAuthContext>>;
  }): Promise<void> {
    const subscriberAuthContext: SerializableAuthContext = {
      ...streamData.authContext,
      workspaceMemberId: this.resolveSubscriberWorkspaceMemberId({
        subscriberAuthContext: streamData.authContext,
        workspaceMemberIdByUserId,
      }),
    };
    const { userWorkspaceId, workspaceMemberId } = subscriberAuthContext;

    if (!isDefined(userWorkspaceId) || !isDefined(workspaceMemberId)) {
      return;
    }

    const objectNameSingular = workspaceEventBatch.objectMetadata.nameSingular;

    const queriesForObject = Object.values(streamData.queries)
      .filter(isRecordGqlOperationSignature)
      .filter((query) => query.objectNameSingular === objectNameSingular);

    if (queriesForObject.length === 0) {
      return;
    }

    const { applicationId } = subscriberAuthContext;
    const permissionsAuthContext: PermissionsAuthContext = {
      type: 'user',
      workspace: { id: workspaceEventBatch.workspaceId },
      workspaceMemberId,
      ...(isDefined(applicationId)
        ? { application: { id: applicationId } }
        : {}),
    };

    const matchedEvents: {
      queryIds: string[];
      objectRecordEvent: ObjectRecordSubscriptionEvent;
    }[] = [];

    const { action } = parseEventNameOrThrow(workspaceEventBatch.name);
    const getSubscriberAuthContext = () =>
      this.findSubscriberAuthContext({
        subscriberAuthContexts,
        workspaceId: workspaceEventBatch.workspaceId,
        userWorkspaceId,
        applicationId,
      });

    const readableEvents =
      await this.recordEventPermissionsReadService.filterReadableEvents({
        authContext: permissionsAuthContext,
        eventBatch: workspaceEventBatch,
        enrichReadableEvents:
          action === DatabaseEventAction.CREATED
            ? (events, unreadableFieldIds) =>
                this.enrichCreatedEventsWithFormulaValues({
                  events,
                  queries: queriesForObject,
                  objectMetadata: workspaceEventBatch.objectMetadata,
                  flatFieldMetadataMaps:
                    permissionsContext.flatFieldMetadataMaps,
                  unreadableFieldIds,
                  getSubscriberAuthContext,
                })
            : undefined,
      });

    for (const event of readableEvents) {
      const filteredEvent: ObjectRecordSubscriptionEvent = {
        action,
        objectNameSingular,
        ...event,
      };

      const matchedQueryIds = this.getMatchingObjectRecordQueryIds({
        queries: streamData.queries,
        event: filteredEvent,
        objectMetadata: workspaceEventBatch.objectMetadata,
        permissionsContext,
      });

      if (matchedQueryIds.length === 0) {
        continue;
      }

      matchedEvents.push({
        queryIds: matchedQueryIds,
        objectRecordEvent: filteredEvent,
      });
    }

    if (matchedEvents.length > 0) {
      try {
        const subscriberWorkspaceAuthContext = await getSubscriberAuthContext();

        await this.enrichEventBatchWithNestedRelations({
          objectMetadata: workspaceEventBatch.objectMetadata,
          events: matchedEvents.map(
            (matchedEvent) => matchedEvent.objectRecordEvent,
          ),
          workspaceId: workspaceEventBatch.workspaceId,
          subscriberAuthContext: subscriberWorkspaceAuthContext,
          permissionsAuthContext,
        });
      } catch (error) {
        if (error instanceof AuthException) {
          return;
        }

        this.logger.warn(
          `Failed to enrich nested relations for ${workspaceEventBatch.name} subscription event, broadcasting without them: ${
            error instanceof Error ? error.message : String(error)
          }`,
          error instanceof Error ? error.stack : undefined,
        );
      }

      const payload: EventStreamPayload = {
        objectRecordEventsWithQueryIds: matchedEvents,
        metadataEvents: [],
      };

      await this.subscriptionService.publishToEventStream({
        workspaceId: workspaceEventBatch.workspaceId,
        eventStreamChannelId: streamChannelId,
        payload,
      });
    }
  }

  private async enrichCreatedEventsWithFormulaValues({
    events,
    queries,
    objectMetadata,
    flatFieldMetadataMaps,
    unreadableFieldIds,
    getSubscriberAuthContext,
  }: {
    events: ObjectRecordEvent[];
    queries: RecordGqlOperationSignature[];
    objectMetadata: FlatObjectMetadata;
    flatFieldMetadataMaps: StreamPermissionsContext['flatFieldMetadataMaps'];
    unreadableFieldIds: string[];
    getSubscriberAuthContext: () => Promise<WorkspaceAuthContext>;
  }): Promise<ObjectRecordEvent[]> {
    const filterFieldNames = new Set(
      queries.flatMap((query) =>
        getRootFilterFieldNames(query.variables?.filter, {
          shouldIncludeFieldReferences: true,
        }),
      ),
    );
    const formulaColumns = [...filterFieldNames].flatMap((fieldName) => {
      const field = findFlatFieldMetadataByName({
        fieldName,
        flatObjectMetadata: objectMetadata,
        flatFieldMetadataMaps,
      });
      if (
        !isDefined(field) ||
        !isQueryTimeFormulaFieldMetadata(field) ||
        unreadableFieldIds.includes(field.id)
      ) {
        return [];
      }

      const compositeColumns = computeCompositeFieldColumnNames(field);

      return compositeColumns.length > 0 ? compositeColumns : [fieldName];
    });

    if (formulaColumns.length === 0) {
      return events;
    }

    try {
      const records = await this.workspaceOrmManager.executeInWorkspaceContext(
        () =>
          this.workspaceOrmManager
            .getRepository(objectMetadata.nameSingular)
            .find({
              select: ['id', ...formulaColumns],
              where: { id: Any(events.map((event) => event.recordId)) },
            }),
        await getSubscriberAuthContext(),
      );
      const recordById = new Map(records.map((record) => [record.id, record]));

      return events.map((event) => {
        const record = recordById.get(event.recordId);

        if (!isDefined(record) || !('after' in event.properties)) {
          return event;
        }

        return {
          ...event,
          properties: {
            ...event.properties,
            after: { ...event.properties.after, ...record },
          },
        };
      });
    } catch (error) {
      this.logger.warn(
        `Failed to load formula values for ${objectMetadata.nameSingular} subscription events`,
        error instanceof Error ? error.stack : undefined,
      );

      return events;
    }
  }

  private async enrichEventBatchWithNestedRelations({
    objectMetadata,
    events,
    workspaceId,
    subscriberAuthContext,
    permissionsAuthContext,
  }: {
    objectMetadata: FlatObjectMetadata;
    events: ObjectRecordEvent[];
    workspaceId: string;
    subscriberAuthContext: WorkspaceAuthContext;
    permissionsAuthContext: PermissionsAuthContext;
  }) {
    const { flatFieldMetadataMaps, flatObjectMetadataMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatObjectMetadataMaps', 'flatFieldMetadataMaps'],
        },
      );

    const allRecords: ObjectRecord[] = [];

    for (const event of events) {
      if ('before' in event.properties) {
        const recordBefore = event.properties.before as Nullable<ObjectRecord>;

        if (isDefined(recordBefore)) {
          allRecords.push(recordBefore);
        }
      }

      if ('after' in event.properties) {
        const recordAfter = event.properties.after as Nullable<ObjectRecord>;

        if (isDefined(recordAfter)) {
          allRecords.push(recordAfter);
        }
      }
    }

    const { readableObjectMetadataIds, unreadableFieldMetadataIds } =
      await this.commonSelectFieldsBuilder.findObjectSelectionMetadataIdsOrThrow(
        {
          authContext: permissionsAuthContext,
          objectMetadataId: objectMetadata.id,
          flatObjectMetadataMaps,
          shouldIncludeRelationTargets: true,
        },
      );

    const { selectedFields } = this.commonSelectFieldsBuilder.buildFromDepth({
      readableObjectMetadataIds,
      unreadableFieldMetadataIds,
      depth: 1,
      flatObjectMetadata: objectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      onlyUseLabelIdentifierFieldsInRelations: true,
      recurseIntoJunctionTableRelations: true,
    });

    const commonQueryParser = new CommonQueryParser({
      flatObjectMetadata: objectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    });

    const selection = commonQueryParser.parseSelectedFields(selectedFields);

    // The ambient context is the writer's, so relations load as the subscriber
    await this.workspaceOrmManager.executeInWorkspaceContext(
      () =>
        this.processNestedRelationsHelper.processNestedRelations({
          flatObjectMetadataMaps,
          flatFieldMetadataMaps,
          parentObjectMetadataItem: objectMetadata,
          parentObjectRecords: allRecords,
          authContext: subscriberAuthContext,
          limit: QUERY_MAX_RECORDS_FROM_RELATION,
          selection,
        }),
      subscriberAuthContext,
    );
  }

  // Streams of one member share their auth context within a batch; null keeps the writer's application out
  private findSubscriberAuthContext({
    subscriberAuthContexts,
    workspaceId,
    userWorkspaceId,
    applicationId,
  }: {
    subscriberAuthContexts: Map<string, Promise<WorkspaceAuthContext>>;
    workspaceId: string;
    userWorkspaceId: string;
    applicationId: string | undefined;
  }): Promise<WorkspaceAuthContext> {
    const key = `${userWorkspaceId}:${applicationId ?? ''}`;
    const cachedAuthContext = subscriberAuthContexts.get(key);

    if (isDefined(cachedAuthContext)) {
      return cachedAuthContext;
    }

    const authContext = this.userWorkspaceAuthContextService.resolve({
      workspaceId,
      userWorkspaceId,
      applicationId: applicationId ?? null,
    });

    subscriberAuthContexts.set(key, authContext);

    return authContext;
  }

  private buildWorkspaceMemberIdByUserId(
    flatWorkspaceMemberMaps: FlatWorkspaceMemberMaps,
  ): Map<string, string> {
    const workspaceMemberIdByUserId = new Map<string, string>();

    for (const flatWorkspaceMember of Object.values(
      flatWorkspaceMemberMaps.byId,
    )) {
      if (
        !isDefined(flatWorkspaceMember) ||
        isDefined(flatWorkspaceMember.deletedAt) ||
        !isDefined(flatWorkspaceMember.userId)
      ) {
        continue;
      }

      workspaceMemberIdByUserId.set(
        flatWorkspaceMember.userId,
        flatWorkspaceMember.id,
      );
    }

    return workspaceMemberIdByUserId;
  }

  // A stream created before the member id was stored only carries the user id
  private resolveSubscriberWorkspaceMemberId({
    subscriberAuthContext,
    workspaceMemberIdByUserId,
  }: {
    subscriberAuthContext: SerializableAuthContext;
    workspaceMemberIdByUserId: Map<string, string>;
  }): string | undefined {
    if (isDefined(subscriberAuthContext.workspaceMemberId)) {
      return subscriberAuthContext.workspaceMemberId;
    }

    if (!isDefined(subscriberAuthContext.userId)) {
      return undefined;
    }

    return workspaceMemberIdByUserId.get(subscriberAuthContext.userId);
  }

  private getMatchingObjectRecordQueryIds({
    queries,
    event,
    objectMetadata,
    permissionsContext,
  }: {
    queries: Record<string, RecordOrMetadataGqlOperationSignature>;
    event: ObjectRecordSubscriptionEvent;
    objectMetadata: FlatObjectMetadata;
    permissionsContext: StreamPermissionsContext;
  }): string[] {
    const matchedQueryIds: string[] = [];

    for (const [queryId, operationSignature] of Object.entries(queries)) {
      if (!isRecordGqlOperationSignature(operationSignature)) {
        continue;
      }

      if (
        this.isQueryMatchingObjectRecordEvent({
          operationSignature,
          event,
          objectMetadata,
          permissionsContext,
        })
      ) {
        matchedQueryIds.push(queryId);
      }
    }

    return matchedQueryIds;
  }

  private isQueryMatchingObjectRecordEvent({
    operationSignature,
    event,
    objectMetadata,
    permissionsContext,
  }: {
    operationSignature: RecordGqlOperationSignature;
    event: ObjectRecordSubscriptionEvent;
    objectMetadata: FlatObjectMetadata;
    permissionsContext: StreamPermissionsContext;
  }): boolean {
    if (operationSignature.objectNameSingular !== event.objectNameSingular) {
      return false;
    }

    const properties = event.properties as {
      after?: object;
      before?: object;
    };

    const deliveredRecord = properties?.after ?? properties?.before;

    if (!isDefined(deliveredRecord)) {
      return false;
    }

    const shouldIgnoreSoftDeleteDefaultFilter =
      event.action === DatabaseEventAction.DELETED ||
      event.action === DatabaseEventAction.RESTORED;

    const queryFilter = operationSignature.variables?.filter ?? {};

    if (Object.keys(queryFilter).length === 0) {
      return true;
    }

    const candidateRecords =
      event.action === DatabaseEventAction.UPDATED
        ? [properties?.after, properties?.before].filter(isDefined)
        : [deliveredRecord];

    return candidateRecords.some((record) =>
      isRecordMatchingFilter({
        record,
        filter: queryFilter,
        flatObjectMetadata: objectMetadata,
        flatFieldMetadataMaps: permissionsContext.flatFieldMetadataMaps,
        flatFieldMetadataOptionMaps:
          permissionsContext.flatFieldMetadataOptionMaps,
        shouldIgnoreSoftDeleteDefaultFilter,
      }),
    );
  }

  private async fetchPermissionsContext(
    workspaceId: string,
  ): Promise<StreamPermissionsContext> {
    return this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatFieldMetadataMaps',
      'flatFieldMetadataOptionMaps',
      'flatObjectMetadataMaps',
    ]);
  }
}
