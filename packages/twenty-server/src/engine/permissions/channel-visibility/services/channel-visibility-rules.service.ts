import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { type ObjectRecordsPermissionsManifest } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { MessageChannelVisibility } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { CHANNEL_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'src/engine/permissions/channel-visibility/constants/channel-child-object-universal-identifiers.constant';
import { buildChannelVisibilityObjectRecordsPermissions } from 'src/engine/permissions/channel-visibility/utils/build-channel-visibility-object-records-permissions.util';
import {
  type UnreadableNestedFieldDeclaration,
  type WorkspaceMemberIndividualRolePrincipal,
} from 'src/engine/permissions/workspace-member-individual-role/types/workspace-member-individual-role.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const { message, messageThread, calendarEvent } = STANDARD_OBJECTS;

@Injectable()
export class ChannelVisibilityRulesService {
  constructor(
    @InjectRepository(MessageChannelEntity)
    private readonly messageChannelRepository: Repository<MessageChannelEntity>,
    @InjectRepository(CalendarChannelEntity)
    private readonly calendarChannelRepository: Repository<CalendarChannelEntity>,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async getRulesBuilder(workspaceId: string): Promise<{
    buildObjectsRecordsPermissions: (
      principal: WorkspaceMemberIndividualRolePrincipal,
    ) => ObjectRecordsPermissionsManifest[];
    unreadableNestedFields: UnreadableNestedFieldDeclaration[];
  }> {
    const { flatFieldMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatFieldMetadataMaps',
      ]);
    const keepExistingFields = (fieldUniversalIdentifiers: string[]) =>
      fieldUniversalIdentifiers.filter((fieldUniversalIdentifier) =>
        isDefined(
          flatFieldMetadataMaps.byUniversalIdentifier[fieldUniversalIdentifier],
        ),
      );
    const [messageChannels, calendarChannels] = await Promise.all([
      this.messageChannelRepository.find({
        where: { workspaceId },
        relations: { connectedAccount: true },
      }),
      this.calendarChannelRepository.find({
        where: { workspaceId },
        relations: { connectedAccount: true },
      }),
    ]);

    return {
      buildObjectsRecordsPermissions: (principal) => [
        buildChannelVisibilityObjectRecordsPermissions({
          principal,
          channels: messageChannels,
          objectUniversalIdentifier: message.universalIdentifier,
          associationRelationFieldUniversalIdentifier:
            message.fields.messageChannelMessageAssociations
              .universalIdentifier,
          channelIdFieldUniversalIdentifier:
            STANDARD_OBJECTS.messageChannelMessageAssociation.fields
              .messageChannelId.universalIdentifier,
          unreadableFieldUniversalIdentifiersByVisibility: {
            [MessageChannelVisibility.SUBJECT]: keepExistingFields([
              message.fields.text.universalIdentifier,
              message.fields.attachments.universalIdentifier,
            ]),
            [MessageChannelVisibility.METADATA]: keepExistingFields([
              message.fields.subject.universalIdentifier,
              message.fields.text.universalIdentifier,
              message.fields.attachments.universalIdentifier,
            ]),
          },
          canUpdateRecords: false,
        }),
        buildChannelVisibilityObjectRecordsPermissions({
          principal,
          channels: calendarChannels,
          objectUniversalIdentifier: calendarEvent.universalIdentifier,
          associationRelationFieldUniversalIdentifier:
            calendarEvent.fields.calendarChannelEventAssociations
              .universalIdentifier,
          channelIdFieldUniversalIdentifier:
            STANDARD_OBJECTS.calendarChannelEventAssociation.fields
              .calendarChannelId.universalIdentifier,
          unreadableFieldUniversalIdentifiersByVisibility: {
            [MessageChannelVisibility.METADATA]: keepExistingFields([
              calendarEvent.fields.title.universalIdentifier,
              calendarEvent.fields.description.universalIdentifier,
              calendarEvent.fields.callRecordings.universalIdentifier,
            ]),
          },
          canUpdateRecords: true,
        }),
        ...[
          ...CHANNEL_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS,
          STANDARD_OBJECTS.attachment.universalIdentifier,
          STANDARD_OBJECTS.callRecording.universalIdentifier,
        ].map((objectUniversalIdentifier) => ({ objectUniversalIdentifier })),
      ],
      unreadableNestedFields: [
        {
          objectUniversalIdentifier: messageThread.universalIdentifier,
          fieldUniversalIdentifier:
            messageThread.fields.subject.universalIdentifier,
          sourceFieldUniversalIdentifier:
            message.fields.subject.universalIdentifier,
        },
      ].filter(
        ({ fieldUniversalIdentifier, sourceFieldUniversalIdentifier }) =>
          keepExistingFields([
            fieldUniversalIdentifier,
            sourceFieldUniversalIdentifier,
          ]).length === 2,
      ),
    };
  }
}
