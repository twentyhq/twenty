import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import {
  EVENT_LIMITS,
  type EmitEventResult,
  type EventOccurrence,
  getEventPropertyValuesErrors,
  getEventSchemaConnectionPropertyName,
} from 'twenty-shared/application';
import { type InputJsonSchema } from 'twenty-shared/logic-function';
import { isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';
import { v4 } from 'uuid';

import {
  EventMetadataException,
  EventMetadataExceptionCode,
} from 'src/engine/metadata-modules/event-metadata/event-metadata.exception';
import { findApplicationFlatEventMetadataOrThrow } from 'src/engine/metadata-modules/event-metadata/utils/find-application-flat-event-metadata-or-throw.util';
import { type OccurrenceConnectedAccount } from 'src/engine/core-modules/trigger/types/occurrence-connected-account.type';
import { TriggerDispatchWorkspaceService } from 'src/engine/core-modules/trigger/services/trigger-dispatch.workspace-service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';

@Injectable()
export class ApplicationEventEmitterService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly triggerDispatchWorkspaceService: TriggerDispatchWorkspaceService,
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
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

    const connectedAccount = await this.findOccurrenceConnectedAccountOrThrow({
      workspaceId,
      applicationId,
      eventName: flatEventMetadata.name,
      schema: flatEventMetadata.schema,
      properties,
    });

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

    await this.triggerDispatchWorkspaceService.dispatchAppEventOccurrence({
      workspaceId,
      emittingApplicationId: applicationId,
      eventUniversalIdentifier: flatEventMetadata.universalIdentifier,
      occurrence,
      connectedAccount,
    });

    return { id: occurrence.id, occurredAt: occurrence.occurredAt };
  }

  private async findOccurrenceConnectedAccountOrThrow({
    workspaceId,
    applicationId,
    eventName,
    schema,
    properties,
  }: {
    workspaceId: string;
    applicationId: string;
    eventName: string;
    schema: Pick<InputJsonSchema, 'properties'>;
    properties: Record<string, unknown>;
  }): Promise<OccurrenceConnectedAccount | undefined> {
    const connectionPropertyName = getEventSchemaConnectionPropertyName(schema);

    if (!isDefined(connectionPropertyName)) {
      return undefined;
    }

    const connectedAccountId = properties[connectionPropertyName];

    const connectedAccount = isString(connectedAccountId)
      ? await this.connectedAccountRepository.findOne({
          where: { id: connectedAccountId, workspaceId, applicationId },
          select: {
            id: true,
            scope: true,
            userWorkspaceId: true,
            archivedAt: true,
          },
        })
      : null;

    if (!isDefined(connectedAccount)) {
      throw new EventMetadataException(
        `Event "${eventName}" property "${connectionPropertyName}" must be a connection of this application`,
        EventMetadataExceptionCode.INVALID_EVENT_PROPERTIES,
      );
    }

    return connectedAccount;
  }
}
