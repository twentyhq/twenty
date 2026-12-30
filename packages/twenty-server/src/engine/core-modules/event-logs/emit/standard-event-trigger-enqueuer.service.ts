import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { type InputJsonSchema } from 'twenty-shared/logic-function';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { type TrackEventProperties } from 'src/engine/core-modules/event-logs/emit/events.type';
import { type StandardTriggerTrackEventName } from 'src/engine/core-modules/event-logs/emit/types/standard-trigger-track-event-name.type';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { DISPATCH_STANDARD_EVENT_TRIGGERS_JOB_NAME } from 'src/engine/core-modules/trigger/constants/dispatch-standard-event-triggers-job-name.constant';
import { type DispatchStandardEventTriggersJobData } from 'src/engine/core-modules/trigger/types/dispatch-standard-event-triggers-job-data.type';
import { isTriggerOfType } from 'src/engine/core-modules/trigger/utils/is-trigger-of-type.util';
import { STANDARD_EVENT_METADATA_DEFINITIONS } from 'src/engine/metadata-modules/event-metadata/constants/standard-event-metadata-definitions.constant';
import { STANDARD_TRIGGER_EVENT_NAME_BY_TRACK_EVENT_NAME } from 'src/engine/metadata-modules/event-metadata/constants/standard-trigger-event-name-by-track-event-name.constant';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class StandardEventTriggerEnqueuerService {
  constructor(
    @InjectMessageQueue(MessageQueue.triggerQueue)
    private readonly triggerQueueService: MessageQueueService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async enqueueIfListenedTo<TEvent extends StandardTriggerTrackEventName>({
    workspaceId,
    userId,
    event,
    properties,
    occurredAt,
  }: {
    workspaceId: string;
    userId: string | null | undefined;
    event: TEvent;
    properties: TrackEventProperties<TEvent>;
    occurredAt: Date;
  }): Promise<void> {
    const eventName = STANDARD_TRIGGER_EVENT_NAME_BY_TRACK_EVENT_NAME[event];
    const {
      universalIdentifier: eventUniversalIdentifier,
      schema,
    }: { universalIdentifier: string; schema: InputJsonSchema } =
      STANDARD_EVENT_METADATA_DEFINITIONS[eventName];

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
          isTriggerOfType(flatTrigger, 'APP_EVENT') &&
          flatTrigger.settings.eventUniversalIdentifier ===
            eventUniversalIdentifier,
      );
    const flatEventMetadata =
      flatEventMetadataMaps.byUniversalIdentifier[eventUniversalIdentifier];

    if (!isListenedTo || !isDefined(flatEventMetadata)) {
      return;
    }

    await this.triggerQueueService.add<DispatchStandardEventTriggersJobData>(
      DISPATCH_STANDARD_EVENT_TRIGGERS_JOB_NAME,
      {
        workspaceId,
        emittingApplicationId: flatEventMetadata.applicationId,
        eventUniversalIdentifier,
        occurrence: {
          id: v4(),
          type: eventName,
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
