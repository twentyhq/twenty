import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import { MessageChannelVisibility } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { In, Repository } from 'typeorm';

import { RecordReadCustomPermissionHandler } from 'src/engine/permissions/record-read-custom-permissions/decorators/record-read-custom-permission-handler.decorator';
import { buildMessageMaskedValues } from 'src/engine/permissions/record-read-custom-permissions/handlers/message/utils/build-message-masked-values.util';
import {
  type RecordReadCustomPermissionEventsInput,
  type RecordReadCustomPermissionHandlerService,
  type RecordReadCustomPermissionRecordsInput,
} from 'src/engine/permissions/record-read-custom-permissions/types/record-read-custom-permission-handler-service.type';
import { findChannelReaderApplicationId } from 'src/engine/permissions/record-read-custom-permissions/utils/find-channel-reader-application-id.util';
import { maskEventFields } from 'src/engine/permissions/record-read-custom-permissions/utils/mask-event-fields.util';
import { maskRecordFields } from 'src/engine/permissions/record-read-custom-permissions/utils/mask-record-fields.util';
import { isApplicationAuthContext } from 'src/engine/core-modules/auth/guards/is-application-auth-context.guard';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { isChannelVisibilityEnforcedByPrincipalBaseAccessRole } from 'src/engine/permissions/channel-visibility/utils/is-channel-visibility-enforced-by-principal-base-access-role.util';
import { isPermissionMainPrincipalWorkspaceMember } from 'src/engine/permissions/internal/principal/utils/is-permission-main-principal-workspace-member.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { type MessageChannelMessageAssociationWorkspaceEntity } from 'src/modules/messaging/common/standard-objects/message-channel-message-association.workspace-entity';

const RESTRICTED_MESSAGE_FIELD_NAMES = Object.keys(
  buildMessageMaskedValues({ isSubjectVisible: false }),
);

@Injectable()
@RecordReadCustomPermissionHandler('message')
export class MessageReadCustomPermissionHandlerService implements RecordReadCustomPermissionHandlerService {
  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    @InjectRepository(MessageChannelEntity)
    private readonly messageChannelRepository: Repository<MessageChannelEntity>,
  ) {}

  public async applyToRecords({
    records,
    authContext,
  }: RecordReadCustomPermissionRecordsInput): Promise<void> {
    if (isChannelVisibilityEnforcedByPrincipalBaseAccessRole(authContext)) {
      return;
    }

    const restrictableMessages = records.filter((message) =>
      RESTRICTED_MESSAGE_FIELD_NAMES.some((fieldName) => fieldName in message),
    );

    if (restrictableMessages.length === 0) {
      return;
    }

    const { fullyVisibleMessageIds, subjectVisibleMessageIds } =
      await this.findVisibleMessageIds({
        messageIds: restrictableMessages.map((message) => message.id),
        workspaceId: authContext.workspace.id,
        applicationId: isApplicationAuthContext(authContext)
          ? authContext.application.id
          : undefined,
      });

    for (const message of restrictableMessages) {
      if (fullyVisibleMessageIds.has(message.id)) {
        continue;
      }

      Object.assign(
        message,
        maskRecordFields({
          record: message,
          maskedValueByFieldName: buildMessageMaskedValues({
            isSubjectVisible: subjectVisibleMessageIds.has(message.id),
          }),
        }),
      );
    }
  }

  public async applyToEvents<TEvent extends ObjectRecordEvent>({
    events,
    permissionsPrincipals,
  }: RecordReadCustomPermissionEventsInput<TEvent>): Promise<TEvent[]> {
    if (
      isPermissionMainPrincipalWorkspaceMember(
        permissionsPrincipals.mainPrincipal,
      )
    ) {
      return events;
    }

    const { fullyVisibleMessageIds, subjectVisibleMessageIds } =
      await this.findVisibleMessageIds({
        messageIds: events.map((event) => event.recordId),
        workspaceId: permissionsPrincipals.workspaceId,
        applicationId: findChannelReaderApplicationId(permissionsPrincipals),
      });

    return events.map((event) =>
      fullyVisibleMessageIds.has(event.recordId)
        ? event
        : maskEventFields({
            event,
            maskedValueByFieldName: buildMessageMaskedValues({
              isSubjectVisible: subjectVisibleMessageIds.has(event.recordId),
            }),
          }),
    );
  }

  public async findVisibleMessageIds({
    messageIds: requestedMessageIds,
    workspaceId,
    applicationId,
  }: {
    messageIds: string[];
    workspaceId: string;
    applicationId: string | undefined;
  }): Promise<{
    fullyVisibleMessageIds: Set<string>;
    subjectVisibleMessageIds: Set<string>;
  }> {
    const fullyVisibleMessageIds = new Set<string>();
    const subjectVisibleMessageIds = new Set<string>();

    const messageIds = [...new Set(requestedMessageIds)].filter(isDefined);

    if (messageIds.length === 0) {
      return { fullyVisibleMessageIds, subjectVisibleMessageIds };
    }

    const messageChannelMessageAssociations =
      await this.workspaceOrmManager.executeInWorkspaceContext(
        async () =>
          this.workspaceOrmManager
            .getRepositoryWithoutPermissionChecks<MessageChannelMessageAssociationWorkspaceEntity>(
              'messageChannelMessageAssociation',
            )
            .find({
              where: { messageId: In(messageIds) },
            }),
        buildSystemAuthContext(workspaceId),
        { lite: true },
      );

    const messageChannelIds = [
      ...new Set(
        messageChannelMessageAssociations.map(
          (association) => association.messageChannelId,
        ),
      ),
    ];

    if (messageChannelIds.length === 0) {
      return { fullyVisibleMessageIds, subjectVisibleMessageIds };
    }

    const messageChannels = await this.messageChannelRepository.find({
      where: { id: In(messageChannelIds), workspaceId },
      select: {
        id: true,
        visibility: true,
        connectedAccount: {
          id: true,
          applicationId: true,
        },
      },
      relations: { connectedAccount: true },
    });

    const messageChannelById = new Map(
      messageChannels.map((messageChannel) => [
        messageChannel.id,
        messageChannel,
      ]),
    );

    for (const association of messageChannelMessageAssociations) {
      const messageChannel = messageChannelById.get(
        association.messageChannelId,
      );

      if (!isDefined(messageChannel)) {
        continue;
      }

      // Email connections carry no applicationId, so an application only sees through channels it created itself
      const isOwnedByApplication =
        isDefined(applicationId) &&
        messageChannel.connectedAccount.applicationId === applicationId;

      if (
        messageChannel.visibility ===
          MessageChannelVisibility.SHARE_EVERYTHING ||
        isOwnedByApplication
      ) {
        fullyVisibleMessageIds.add(association.messageId);
      } else if (
        messageChannel.visibility === MessageChannelVisibility.SUBJECT
      ) {
        subjectVisibleMessageIds.add(association.messageId);
      }
    }

    return { fullyVisibleMessageIds, subjectVisibleMessageIds };
  }
}
