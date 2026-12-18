import { UseFilters, UseGuards, UsePipes } from '@nestjs/common';
import { Args, Mutation, Subscription } from '@nestjs/graphql';

import { mapAsyncIterator } from '@graphql-tools/utils';

import { type APP_LOCALES } from 'twenty-shared/translations';
import { isDefined } from 'twenty-shared/utils';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { PreventNestToAutoLogGraphqlErrorsFilter } from 'src/engine/core-modules/graphql/filters/prevent-nest-to-auto-log-graphql-errors.filter';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { type SerializableAuthContext } from 'src/engine/core-modules/auth/types/serializable-auth-context.type';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthSerializableContext } from 'src/engine/decorators/auth/auth-serializable-context.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { RequestLocale } from 'src/engine/decorators/locale/request-locale.decorator';
import { AllowSuspendedWorkspace } from 'src/engine/decorators/auth/allow-suspended-workspace.decorator';
import { APPLICATION_KEEPALIVE_INTERVAL_MS } from 'src/engine/subscriptions/constants/application-keepalive-interval-ms.constant';
import { EVENT_STREAM_TTL_MS } from 'src/engine/subscriptions/constants/event-stream-ttl.constant';
import { AddQuerySubscriptionInput } from 'src/engine/subscriptions/dtos/add-query-subscription.input';
import { EventSubscriptionDTO } from 'src/engine/subscriptions/dtos/event-subscription.dto';
import { RemoveQueryFromEventStreamInput } from 'src/engine/subscriptions/dtos/remove-query-subscription.input';
import { WorkspaceEventStreamQueryChangesInput } from 'src/engine/subscriptions/dtos/workspace-event-stream-query-changes.input';
import { EventStreamExceptionFilter } from 'src/engine/subscriptions/event-stream-exception.filter';
import {
  EventStreamException,
  EventStreamExceptionCode,
} from 'src/engine/subscriptions/event-stream.exception';
import { EventStreamService } from 'src/engine/subscriptions/event-stream.service';
import { MetadataEventResolutionService } from 'src/engine/subscriptions/metadata-event/services/metadata-event-resolution.service';
import { SubscriptionService } from 'src/engine/subscriptions/subscription.service';
import { type EventStreamPayload } from 'src/engine/subscriptions/types/event-stream-payload.type';
import { eventStreamIdToChannelId } from 'src/engine/subscriptions/utils/get-channel-id-from-event-stream-id';
import { wrapAsyncIteratorWithLifecycle } from 'src/engine/subscriptions/utils/wrap-async-iterator-with-lifecycle';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';

@MetadataResolver()
@AllowSuspendedWorkspace()
@UseGuards(
  AccessPolicyGuard({
    authPrincipals: {
      userSession: {
        standard: true,
        impersonated: true,
        playground: true,
        workspaceAgnostic: false,
      },
      apiKey: false,
      oauthClient: { withUser: true, withoutUser: false },
      application: { withUser: true, withoutUser: false },
    },
    requiredPermissionFlags: [],
  }),
)
@UsePipes(ResolverValidationPipe)
@UseFilters(
  EventStreamExceptionFilter,
  PreventNestToAutoLogGraphqlErrorsFilter,
  AuthGraphqlApiExceptionFilter,
)
export class EventStreamResolver {
  constructor(
    private readonly subscriptionService: SubscriptionService,
    private readonly eventStreamService: EventStreamService,
    private readonly exceptionHandlerService: ExceptionHandlerService,
    private readonly metadataEventResolutionService: MetadataEventResolutionService,
  ) {}

  @Subscription(() => EventSubscriptionDTO, {
    nullable: true,
    resolve: (
      payload: EventStreamPayload,
      variables: { eventStreamId: string },
    ) => {
      return {
        eventStreamId: variables.eventStreamId,
        objectRecordEventsWithQueryIds: payload.objectRecordEventsWithQueryIds,
        metadataEvents: payload.metadataEvents,
        queueJobEvents: payload.queueJobEvents ?? [],
      };
    },
  })
  async onEventSubscription(
    @Args('eventStreamId') eventStreamId: string,
    @RequestLocale() locale: keyof typeof APP_LOCALES | undefined,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthSerializableContext() authContext: SerializableAuthContext,
  ) {
    const eventStreamChannelId = eventStreamIdToChannelId(eventStreamId);

    const existingStreamData = await this.eventStreamService.getStreamData(
      workspace.id,
      eventStreamChannelId,
    );

    if (isDefined(existingStreamData)) {
      const isAuthorized = this.eventStreamService.isAuthorized({
        streamData: existingStreamData,
        authContext,
      });

      if (!isAuthorized) {
        throw new EventStreamException(
          'Event stream already exists',
          EventStreamExceptionCode.EVENT_STREAM_ALREADY_EXISTS,
        );
      }

      await this.eventStreamService.destroyEventStream({
        workspaceId: workspace.id,
        eventStreamChannelId,
      });
    }

    await this.eventStreamService.createEventStream({
      workspaceId: workspace.id,
      eventStreamChannelId,
      authContext,
    });

    let iterator: AsyncIterableIterator<EventStreamPayload>;

    try {
      const rawIterator = await this.subscriptionService.subscribeToEventStream(
        {
          workspaceId: workspace.id,
          eventStreamChannelId,
        },
      );

      // Events are published once per workspace, so the locale is applied per subscriber here
      iterator = mapAsyncIterator(rawIterator, async (payload) => ({
        ...payload,
        metadataEvents:
          await this.metadataEventResolutionService.resolveMetadataEvents({
            metadataEvents: payload.metadataEvents,
            locale,
            workspaceId: workspace.id,
          }),
      }));
    } catch (error) {
      await this.eventStreamService.destroyEventStream({
        workspaceId: workspace.id,
        eventStreamChannelId,
      });
      throw error;
    }

    let lastTtlRefreshAt = 0;

    return wrapAsyncIteratorWithLifecycle(() => iterator, {
      heartbeatStart: 'on-first-next',
      heartbeatErrorBehavior: 'ignore',
      initialValue: {
        objectRecordEventsWithQueryIds: [],
        metadataEvents: [],
      },
      onHeartbeat: async () => {
        const now = Date.now();

        if (now - lastTtlRefreshAt > EVENT_STREAM_TTL_MS / 5) {
          lastTtlRefreshAt = now;
          await this.eventStreamService.refreshEventStreamTTL({
            workspaceId: workspace.id,
            eventStreamChannelId,
          });
        }

        await this.subscriptionService.publishToEventStream({
          workspaceId: workspace.id,
          eventStreamChannelId,
          payload: {
            objectRecordEventsWithQueryIds: [],
            metadataEvents: [],
          },
        });

        return true;
      },
      heartbeatIntervalMs: APPLICATION_KEEPALIVE_INTERVAL_MS,
      onCleanup: () =>
        this.eventStreamService.destroyEventStream({
          workspaceId: workspace.id,
          eventStreamChannelId,
        }),
      onCleanupError: (error) =>
        this.exceptionHandlerService.captureExceptions([error], {
          workspace: { id: workspace.id },
          additionalData: { eventStreamChannelId },
        }),
    });
  }

  @Mutation(() => Boolean)
  async updateEventStreamQueries(
    @Args('input') input: WorkspaceEventStreamQueryChangesInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthSerializableContext() authContext: SerializableAuthContext,
  ): Promise<boolean> {
    return this.eventStreamService.updateQueries({
      workspaceId: workspace.id,
      eventStreamChannelId: eventStreamIdToChannelId(input.eventStreamId),
      authContext,
      queriesToAdd: input.queriesToAdd,
      queryIdsToRemove: input.queryIdsToRemove,
    });
  }

  @Mutation(() => Boolean)
  async addQueryToEventStream(
    @Args('input') input: AddQuerySubscriptionInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthSerializableContext() authContext: SerializableAuthContext,
  ): Promise<boolean> {
    return this.eventStreamService.updateQueries({
      workspaceId: workspace.id,
      eventStreamChannelId: eventStreamIdToChannelId(input.eventStreamId),
      authContext,
      queriesToAdd: [input],
      queryIdsToRemove: [],
    });
  }

  @Mutation(() => Boolean)
  async removeQueryFromEventStream(
    @Args('input') input: RemoveQueryFromEventStreamInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthSerializableContext() authContext: SerializableAuthContext,
  ): Promise<boolean> {
    return this.eventStreamService.updateQueries({
      workspaceId: workspace.id,
      eventStreamChannelId: eventStreamIdToChannelId(input.eventStreamId),
      authContext,
      queriesToAdd: [],
      queryIdsToRemove: [input.queryId],
    });
  }
}
