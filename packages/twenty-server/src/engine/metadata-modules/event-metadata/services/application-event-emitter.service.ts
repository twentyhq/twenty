import { Injectable, Logger } from '@nestjs/common';

import {
  EVENT_LIMITS,
  type EmitEventResult,
  type EventOccurrence,
  getEventPropertyValuesErrors,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import {
  EventMetadataException,
  EventMetadataExceptionCode,
} from 'src/engine/metadata-modules/event-metadata/event-metadata.exception';
import { findApplicationFlatEventMetadataOrThrow } from 'src/engine/metadata-modules/event-metadata/utils/find-application-flat-event-metadata-or-throw.util';
import { AgentAppEventTriggerService } from 'src/engine/metadata-modules/ai/ai-agent-trigger/services/agent-app-event-trigger.service';
import { AppEventTriggerService } from 'src/engine/core-modules/logic-function/logic-function-trigger/triggers/app-event/app-event-trigger.service';
import { WorkflowAppEventTriggerWorkspaceService } from 'src/modules/workflow/workflow-trigger/automated-trigger/workspace-services/workflow-app-event-trigger.workspace-service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class ApplicationEventEmitterService {
  private readonly logger = new Logger(ApplicationEventEmitterService.name);

  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly appEventTriggerService: AppEventTriggerService,
    private readonly agentAppEventTriggerService: AgentAppEventTriggerService,
    private readonly workflowAppEventTriggerWorkspaceService: WorkflowAppEventTriggerWorkspaceService,
  ) {}

  async emit({
    workspaceId,
    applicationId,
    event,
    eventUniversalIdentifier,
    id,
    properties,
  }: {
    workspaceId: string;
    applicationId: string;
    event?: string;
    eventUniversalIdentifier?: string;
    id?: string;
    properties: Record<string, unknown>;
  }): Promise<EmitEventResult> {
    const { flatEventMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatEventMetadataMaps',
      ]);

    const flatEventMetadata = findApplicationFlatEventMetadataOrThrow({
      flatEventMetadataMaps,
      applicationId,
      name: event,
      universalIdentifier: eventUniversalIdentifier,
    });

    const propertyErrors = getEventPropertyValuesErrors({
      eventName: flatEventMetadata.name,
      schema: flatEventMetadata.schema,
      values: properties,
    });

    if (propertyErrors.length > 0) {
      throw new EventMetadataException(
        propertyErrors.join('; '),
        EventMetadataExceptionCode.INVALID_EVENT_PROPERTIES,
      );
    }

    const occurrence: EventOccurrence = {
      id: id ?? v4(),
      type: flatEventMetadata.name,
      occurredAt: new Date().toISOString(),
      properties,
    };

    if (
      Buffer.byteLength(JSON.stringify(occurrence)) >
      EVENT_LIMITS.MAX_PAYLOAD_BYTES
    ) {
      throw new EventMetadataException(
        `An event occurrence cannot exceed ${EVENT_LIMITS.MAX_PAYLOAD_BYTES} bytes`,
        EventMetadataExceptionCode.INVALID_EVENT_PROPERTIES,
      );
    }

    const listenerTarget = {
      workspaceId,
      applicationId,
      eventUniversalIdentifier: flatEventMetadata.universalIdentifier,
      occurrence,
    };

    // A receiver that refuses the occurrence must not keep it from the others
    const [refusal, ...otherRefusals] = (
      await Promise.allSettled([
        this.appEventTriggerService.triggerLogicFunctions(listenerTarget),
        this.agentAppEventTriggerService.triggerAgents(listenerTarget),
        this.workflowAppEventTriggerWorkspaceService.triggerWorkflows(
          listenerTarget,
        ),
      ])
    ).filter((result) => result.status === 'rejected');

    for (const otherRefusal of otherRefusals) {
      this.logger.warn(
        `App event ${occurrence.id} in workspace ${workspaceId} also refused by a receiver: ${otherRefusal.reason}`,
      );
    }

    if (isDefined(refusal)) {
      throw refusal.reason;
    }

    return { id: occurrence.id, occurredAt: occurrence.occurredAt };
  }
}
