import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { MessageChannelVisibility } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { CALENDAR_CHANNEL_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'src/engine/permissions/internal/channel-visibility/constants/calendar-channel-child-object-universal-identifiers.constant';
import { MESSAGE_CHANNEL_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'src/engine/permissions/internal/channel-visibility/constants/message-channel-child-object-universal-identifiers.constant';
import {
  buildChannelVisibilityObjectRecordsPermissions,
  type ChannelVisibilityRulesDeclaration,
} from 'src/engine/permissions/internal/channel-visibility/utils/build-channel-visibility-object-records-permissions.util';
import { type UnreadableNestedFieldDeclaration } from 'src/engine/permissions/internal/principal-base-access-role/types/principal-base-access-role.type';
import { buildPrincipalBaseAccessRoleObjectsRecordsPermissions } from 'src/engine/permissions/internal/principal-base-access-role/utils/build-principal-base-access-role-objects-records-permissions.util';
import { getBaseAccessRolePrincipals } from 'src/engine/permissions/internal/principal-base-access-role/utils/get-base-access-role-principals.util';
import { PrincipalBaseAccessRoleService } from 'src/engine/permissions/principal-base-access-role/services/principal-base-access-role.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const {
  message,
  messageThread,
  messageChannelMessageAssociation,
  attachment,
  calendarEvent,
  calendarChannelEventAssociation,
  callRecording,
} = STANDARD_OBJECTS;

type ChannelRulesDeclaration = ChannelVisibilityRulesDeclaration & {
  coveredObjectUniversalIdentifiers: string[];
  unreadableNestedFields: UnreadableNestedFieldDeclaration[];
};

const MESSAGE_CHANNEL_RULES: ChannelRulesDeclaration = {
  coveredObjectUniversalIdentifiers: [
    message.universalIdentifier,
    ...MESSAGE_CHANNEL_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS,
    attachment.universalIdentifier,
  ],
  objectUniversalIdentifier: message.universalIdentifier,
  associationRelationFieldUniversalIdentifier:
    message.fields.messageChannelMessageAssociations.universalIdentifier,
  channelIdFieldUniversalIdentifier:
    messageChannelMessageAssociation.fields.messageChannelId
      .universalIdentifier,
  unreadableFieldUniversalIdentifiersByVisibility: {
    [MessageChannelVisibility.SUBJECT]: [
      message.fields.text.universalIdentifier,
      message.fields.attachments.universalIdentifier,
    ],
    [MessageChannelVisibility.METADATA]: [
      message.fields.subject.universalIdentifier,
      message.fields.text.universalIdentifier,
      message.fields.attachments.universalIdentifier,
    ],
  },
  canUpdateRecords: false,
  unreadableNestedFields: [
    {
      objectUniversalIdentifier: messageThread.universalIdentifier,
      fieldUniversalIdentifier:
        messageThread.fields.subject.universalIdentifier,
      sourceFieldUniversalIdentifier:
        message.fields.subject.universalIdentifier,
    },
  ],
};

const CALENDAR_CHANNEL_RULES: ChannelRulesDeclaration = {
  coveredObjectUniversalIdentifiers: [
    calendarEvent.universalIdentifier,
    ...CALENDAR_CHANNEL_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS,
    callRecording.universalIdentifier,
  ],
  objectUniversalIdentifier: calendarEvent.universalIdentifier,
  associationRelationFieldUniversalIdentifier:
    calendarEvent.fields.calendarChannelEventAssociations.universalIdentifier,
  channelIdFieldUniversalIdentifier:
    calendarChannelEventAssociation.fields.calendarChannelId
      .universalIdentifier,
  unreadableFieldUniversalIdentifiersByVisibility: {
    [MessageChannelVisibility.METADATA]: [
      calendarEvent.fields.title.universalIdentifier,
      calendarEvent.fields.description.universalIdentifier,
      calendarEvent.fields.callRecordings.universalIdentifier,
    ],
  },
  canUpdateRecords: true,
  unreadableNestedFields: [],
};

@Injectable()
export class ChannelRuleSyncService {
  constructor(
    @InjectRepository(MessageChannelEntity)
    private readonly messageChannelRepository: Repository<MessageChannelEntity>,
    @InjectRepository(CalendarChannelEntity)
    private readonly calendarChannelRepository: Repository<CalendarChannelEntity>,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly principalBaseAccessRoleService: PrincipalBaseAccessRoleService,
  ) {}

  async syncMessageChannelRules(workspaceId: string): Promise<void> {
    await this.syncRules({
      workspaceId,
      channels: await this.messageChannelRepository.find({
        where: { workspaceId },
        relations: { connectedAccount: true },
      }),
      channelRules: MESSAGE_CHANNEL_RULES,
    });
  }

  async syncCalendarChannelRules(workspaceId: string): Promise<void> {
    await this.syncRules({
      workspaceId,
      channels: await this.calendarChannelRepository.find({
        where: { workspaceId },
        relations: { connectedAccount: true },
      }),
      channelRules: CALENDAR_CHANNEL_RULES,
    });
  }

  private async syncRules({
    workspaceId,
    channels,
    channelRules: {
      coveredObjectUniversalIdentifiers,
      unreadableNestedFields,
      ...visibilityRules
    },
  }: {
    workspaceId: string;
    channels: (MessageChannelEntity | CalendarChannelEntity)[];
    channelRules: ChannelRulesDeclaration;
  }): Promise<void> {
    const {
      flatWorkspaceMemberMaps,
      flatApplicationMaps,
      roleIdsByTarget,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatWorkspaceMemberMaps',
      'flatApplicationMaps',
      'roleIdsByTarget',
      'flatObjectMetadataMaps',
      'flatFieldMetadataMaps',
    ]);
    const isExistingField = (fieldUniversalIdentifier: string) =>
      isDefined(
        flatFieldMetadataMaps.byUniversalIdentifier[fieldUniversalIdentifier],
      );

    await this.principalBaseAccessRoleService.syncPrincipalBaseAccessRoles({
      workspaceId,
      objectUniversalIdentifiers: coveredObjectUniversalIdentifiers,
      principalBaseAccessRoles: getBaseAccessRolePrincipals({
        flatWorkspaceMemberMaps,
        flatApplicationMaps,
        roleIdsByTarget,
      }).map((principal) => ({
        principal,
        recordsPermissions: {
          objects: buildPrincipalBaseAccessRoleObjectsRecordsPermissions({
            objectUniversalIdentifiers: coveredObjectUniversalIdentifiers,
            flatObjectMetadataMaps,
            objectsRecordsPermissions: [
              buildChannelVisibilityObjectRecordsPermissions({
                ...visibilityRules,
                principal,
                channels,
                isExistingField,
              }),
            ],
          }),
        },
        unreadableNestedFields: unreadableNestedFields.filter(
          ({ fieldUniversalIdentifier, sourceFieldUniversalIdentifier }) =>
            isExistingField(fieldUniversalIdentifier) &&
            isExistingField(sourceFieldUniversalIdentifier),
        ),
      })),
    });
  }
}
