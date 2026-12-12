import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { type ObjectRecordsPermissionsManifest } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { MessageChannelVisibility } from 'twenty-shared/types';
import { Repository } from 'typeorm';

import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { MESSAGE_CHANNEL_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'src/engine/permissions/channel-visibility/constants/message-channel-child-object-universal-identifiers.constant';
import { buildChannelVisibilityObjectRecordsPermissions } from 'src/engine/permissions/channel-visibility/utils/build-channel-visibility-object-records-permissions.util';
import { filterExistingFieldUniversalIdentifiers } from 'src/engine/permissions/channel-visibility/utils/filter-existing-field-universal-identifiers.util';
import { type BaseAccessRolePrincipal } from 'src/engine/permissions/principal-base-access-role/types/principal-base-access-role.type';
import { PrincipalBaseAccessRoleService } from 'src/engine/permissions/principal-base-access-role/services/principal-base-access-role.service';
import { buildPrincipalBaseAccessRoleObjectsRecordsPermissions } from 'src/engine/permissions/principal-base-access-role/utils/build-principal-base-access-role-objects-records-permissions.util';
import { getBaseAccessRolePrincipals } from 'src/engine/permissions/principal-base-access-role/utils/get-base-access-role-principals.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const { message, messageThread, attachment } = STANDARD_OBJECTS;

const MESSAGE_CHANNEL_OBJECT_UNIVERSAL_IDENTIFIERS = [
  message.universalIdentifier,
  ...MESSAGE_CHANNEL_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS,
  attachment.universalIdentifier,
];

@Injectable()
export class MessageChannelRuleSyncService {
  constructor(
    @InjectRepository(MessageChannelEntity)
    private readonly messageChannelRepository: Repository<MessageChannelEntity>,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly principalBaseAccessRoleService: PrincipalBaseAccessRoleService,
  ) {}

  async syncRules(workspaceId: string): Promise<void> {
    const {
      flatWorkspaceMemberMaps,
      flatApplicationMaps,
      flatRoleTargetByApplicationIdMaps,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatWorkspaceMemberMaps',
      'flatApplicationMaps',
      'flatRoleTargetByApplicationIdMaps',
      'flatObjectMetadataMaps',
      'flatFieldMetadataMaps',
    ]);
    const keepExistingFields = (fieldUniversalIdentifiers: string[]) =>
      filterExistingFieldUniversalIdentifiers({
        fieldUniversalIdentifiers,
        flatFieldMetadataMaps,
      });
    const messageChannels = await this.messageChannelRepository.find({
      where: { workspaceId },
      relations: { connectedAccount: true },
    });

    const buildMessageObjectsRecordsPermissions = (
      principal: BaseAccessRolePrincipal,
    ): ObjectRecordsPermissionsManifest[] => {
      if (principal.type === 'application') {
        return [];
      }

      return [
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
      ];
    };

    await this.principalBaseAccessRoleService.syncPrincipalBaseAccessRoles({
      workspaceId,
      objectUniversalIdentifiers: MESSAGE_CHANNEL_OBJECT_UNIVERSAL_IDENTIFIERS,
      principalBaseAccessRoles: getBaseAccessRolePrincipals({
        flatWorkspaceMemberMaps,
        flatApplicationMaps,
        flatRoleTargetByApplicationIdMaps,
      }).map((principal) => ({
        principal,
        recordsPermissions: {
          objects: buildPrincipalBaseAccessRoleObjectsRecordsPermissions({
            objectUniversalIdentifiers:
              MESSAGE_CHANNEL_OBJECT_UNIVERSAL_IDENTIFIERS,
            flatObjectMetadataMaps,
            objectsRecordsPermissions:
              buildMessageObjectsRecordsPermissions(principal),
          }),
        },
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
      })),
    });
  }
}
