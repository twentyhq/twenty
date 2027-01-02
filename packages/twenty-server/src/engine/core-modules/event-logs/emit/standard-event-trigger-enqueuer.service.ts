import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { TRACK_EVENT_DEFINITIONS } from 'src/engine/core-modules/event-logs/emit/constants/track-event-definitions.constant';
import { type TrackEventName } from 'src/engine/core-modules/event-logs/emit/events.type';
import { type TrackEventDefinition } from 'src/engine/core-modules/event-logs/emit/types/track-event-definition.type';
import { type WorkspaceEventOccurrence } from 'src/engine/core-modules/event-logs/emit/types/workspace-event-occurrence.type';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { DISPATCH_STANDARD_EVENT_TRIGGERS_JOB_NAME } from 'src/engine/core-modules/trigger/constants/dispatch-standard-event-triggers-job-name.constant';
import { type DispatchStandardEventTriggersJobData } from 'src/engine/core-modules/trigger/types/dispatch-standard-event-triggers-job-data.type';
import { isFlatTriggerOfType } from 'src/engine/metadata-modules/flat-trigger/utils/is-flat-trigger-of-type.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class StandardEventTriggerEnqueuerService {
  constructor(
    @InjectMessageQueue(MessageQueue.triggerQueue)
    private readonly triggerQueueService: MessageQueueService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async enqueueIfListenedTo<TEvent extends TrackEventName>({
    event,
    occurrence: {
      contextFields: { workspaceId, userId },
      properties,
      occurredAt,
    },
  }: {
    event: TEvent;
    occurrence: WorkspaceEventOccurrence<TEvent>;
  }): Promise<void> {
    const {
      universalIdentifier,
      triggerPermissionFlag,
      schema,
    }: TrackEventDefinition = TRACK_EVENT_DEFINITIONS[event];

    if (
      !isNonEmptyString(workspaceId) ||
      !isDefined(universalIdentifier) ||
      !isDefined(triggerPermissionFlag)
    ) {
      return;
    }

    const { flatTriggerMaps, flatEventMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatTriggerMaps',
        'flatEventMetadataMaps',
      ]);

    const isListenedTo = Object.values(flatTriggerMaps.byUniversalIdentifier)
      .filter(isDefined)
      .some(
        (flatTrigger) =>
          flatTrigger.isActive &&
          isFlatTriggerOfType(flatTrigger, 'APP_EVENT') &&
          flatTrigger.settings.eventUniversalIdentifier === universalIdentifier,
      );
    const flatEventMetadata =
      flatEventMetadataMaps.byUniversalIdentifier[universalIdentifier];

    if (!isListenedTo || !isDefined(flatEventMetadata)) {
      return;
    }

    await this.triggerQueueService.add<DispatchStandardEventTriggersJobData>(
      DISPATCH_STANDARD_EVENT_TRIGGERS_JOB_NAME,
      {
        workspaceId,
        emittingApplicationId: flatEventMetadata.applicationId,
        eventUniversalIdentifier: universalIdentifier,
        occurrence: {
          id: v4(),
          type: event,
          occurredAt: occurredAt.toISOString(),
          properties: {
            // The logs keep the acting user in a column of its own, which triggers do not see
            ...(isNonEmptyString(userId) &&
              isDefined(schema.properties?.actorUserId) && {
                actorUserId: userId,
              }),
            ...properties,
          },
        },
      },
      { retryLimit: 3, workspaceId, isWorkspaceJob: true },
    );
  }
}
