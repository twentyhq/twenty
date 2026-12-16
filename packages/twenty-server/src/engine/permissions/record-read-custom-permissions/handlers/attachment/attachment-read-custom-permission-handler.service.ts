import { Injectable } from '@nestjs/common';

import { isUndefined } from '@sniptt/guards';
import { FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED } from 'twenty-shared/constants';
import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { type ObjectRecord } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { In } from 'typeorm';

import { RecordReadCustomPermissionHandler } from 'src/engine/permissions/record-read-custom-permissions/decorators/record-read-custom-permission-handler.decorator';
import { findAttachmentEventTargetMessageIds } from 'src/engine/permissions/record-read-custom-permissions/handlers/attachment/utils/find-attachment-event-target-message-ids.util';
import { isAttachmentEventVisible } from 'src/engine/permissions/record-read-custom-permissions/handlers/attachment/utils/is-attachment-event-visible.util';
import {
  type RecordReadCustomPermissionEventsInput,
  type RecordReadCustomPermissionHandlerService,
  type RecordReadCustomPermissionRecordsInput,
} from 'src/engine/permissions/record-read-custom-permissions/types/record-read-custom-permission-handler-service.type';
import { findChannelReaderApplicationId } from 'src/engine/permissions/record-read-custom-permissions/utils/find-channel-reader-application-id.util';
import { maskEventFields } from 'src/engine/permissions/record-read-custom-permissions/utils/mask-event-fields.util';
import { maskRecordFields } from 'src/engine/permissions/record-read-custom-permissions/utils/mask-record-fields.util';
import { isApplicationAuthContext } from 'src/engine/core-modules/auth/guards/is-application-auth-context.guard';
import { isChannelVisibilityEnforcedByPrincipalBaseAccessRole } from 'src/engine/permissions/channel-visibility/utils/is-channel-visibility-enforced-by-principal-base-access-role.util';
import { isPermissionMainPrincipalWorkspaceMember } from 'src/engine/permissions/internal/principal/utils/is-permission-main-principal-workspace-member.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type AttachmentWorkspaceEntity } from 'src/modules/attachment/standard-objects/attachment.workspace-entity';
import { MessageReadCustomPermissionHandlerService } from 'src/engine/permissions/record-read-custom-permissions/handlers/message/message-read-custom-permission-handler.service';

const buildAttachmentMaskedValues = () => ({
  name: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
  fullPath: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
  file: [],
  // Holds the indexed words of the file name
  searchVector: null,
});

const RESTRICTED_ATTACHMENT_FIELD_NAMES = Object.keys(
  buildAttachmentMaskedValues(),
);

// Message files are readable from the attachment object too, so they follow the message's channel visibility here as well
@Injectable()
@RecordReadCustomPermissionHandler('attachment')
export class AttachmentReadCustomPermissionHandlerService implements RecordReadCustomPermissionHandlerService {
  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly messageReadCustomPermissionHandlerService: MessageReadCustomPermissionHandlerService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  public async applyToRecords({
    records,
    authContext,
  }: RecordReadCustomPermissionRecordsInput): Promise<void> {
    if (isChannelVisibilityEnforcedByPrincipalBaseAccessRole(authContext)) {
      return;
    }

    const restrictableAttachments = records.filter((attachment) =>
      RESTRICTED_ATTACHMENT_FIELD_NAMES.some(
        (fieldName) => fieldName in attachment,
      ),
    );

    if (restrictableAttachments.length === 0) {
      return;
    }

    // targetMessageId only exists once the workspace upgrade has run
    const { flatFieldMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(
        authContext.workspace.id,
        ['flatFieldMetadataMaps'],
      );

    if (
      !isDefined(
        flatFieldMetadataMaps.byUniversalIdentifier[
          STANDARD_OBJECTS.attachment.fields.targetMessage.universalIdentifier
        ],
      )
    ) {
      return;
    }

    const targetMessageIdByAttachmentId = await this.findTargetMessageIds({
      attachments: restrictableAttachments,
      workspaceId: authContext.workspace.id,
    });

    if (targetMessageIdByAttachmentId.size === 0) {
      return;
    }

    const { fullyVisibleMessageIds } =
      await this.messageReadCustomPermissionHandlerService.findVisibleMessageIds(
        {
          messageIds: [...targetMessageIdByAttachmentId.values()],
          workspaceId: authContext.workspace.id,
          applicationId: isApplicationAuthContext(authContext)
            ? authContext.application.id
            : undefined,
        },
      );

    for (const attachment of restrictableAttachments) {
      const targetMessageId = targetMessageIdByAttachmentId.get(attachment.id);

      if (
        !isDefined(targetMessageId) ||
        fullyVisibleMessageIds.has(targetMessageId)
      ) {
        continue;
      }

      Object.assign(
        attachment,
        maskRecordFields({
          record: attachment,
          maskedValueByFieldName: buildAttachmentMaskedValues(),
        }),
      );
    }
  }

  public async applyToEvents<TEvent extends ObjectRecordEvent>({
    events,
    permissionsPrincipals,
    flatFieldMetadataMaps,
  }: RecordReadCustomPermissionEventsInput<TEvent>): Promise<TEvent[]> {
    if (
      isPermissionMainPrincipalWorkspaceMember(
        permissionsPrincipals.mainPrincipal,
      ) ||
      !isDefined(
        flatFieldMetadataMaps.byUniversalIdentifier[
          STANDARD_OBJECTS.attachment.fields.targetMessage.universalIdentifier
        ],
      )
    ) {
      return events;
    }

    const { workspaceId } = permissionsPrincipals;
    const eventsWithSnapshotTargets = events.map((event) => ({
      event,
      targetMessageIds: findAttachmentEventTargetMessageIds(event),
    }));
    const storedTargetMessageIdByAttachmentId =
      await this.findStoredTargetMessageIds({
        attachmentIds: eventsWithSnapshotTargets
          .filter(({ targetMessageIds }) => targetMessageIds.some(isUndefined))
          .map(({ event }) => event.recordId),
        workspaceId,
      });
    const eventsWithTargets = eventsWithSnapshotTargets.map(
      ({ event, targetMessageIds }) => ({
        event,
        targetMessageIds: targetMessageIds.map((targetMessageId) =>
          isUndefined(targetMessageId)
            ? storedTargetMessageIdByAttachmentId.get(event.recordId)
            : targetMessageId,
        ),
      }),
    );

    const { fullyVisibleMessageIds } =
      await this.messageReadCustomPermissionHandlerService.findVisibleMessageIds(
        {
          messageIds: eventsWithTargets
            .flatMap(({ targetMessageIds }) => targetMessageIds)
            .filter(isDefined),
          workspaceId,
          applicationId: findChannelReaderApplicationId(permissionsPrincipals),
        },
      );

    return eventsWithTargets.map(({ event, targetMessageIds }) =>
      isAttachmentEventVisible({ targetMessageIds, fullyVisibleMessageIds })
        ? event
        : maskEventFields({
            event,
            maskedValueByFieldName: buildAttachmentMaskedValues(),
          }),
    );
  }

  private async findTargetMessageIds({
    attachments,
    workspaceId,
  }: {
    attachments: ObjectRecord[];
    workspaceId: string;
  }): Promise<Map<string, string>> {
    const targetMessageIdByAttachmentId = new Map<string, string>();
    const attachmentIdsToLookUp: string[] = [];

    for (const attachment of attachments) {
      if (!('targetMessageId' in attachment)) {
        attachmentIdsToLookUp.push(attachment.id);
      } else if (isDefined(attachment.targetMessageId)) {
        targetMessageIdByAttachmentId.set(
          attachment.id,
          attachment.targetMessageId,
        );
      }
    }

    const storedTargetMessageIdByAttachmentId =
      await this.findStoredTargetMessageIds({
        attachmentIds: attachmentIdsToLookUp,
        workspaceId,
      });

    for (const [
      attachmentId,
      targetMessageId,
    ] of storedTargetMessageIdByAttachmentId) {
      if (isDefined(targetMessageId)) {
        targetMessageIdByAttachmentId.set(attachmentId, targetMessageId);
      }
    }

    return targetMessageIdByAttachmentId;
  }

  private async findStoredTargetMessageIds({
    attachmentIds,
    workspaceId,
  }: {
    attachmentIds: string[];
    workspaceId: string;
  }): Promise<Map<string, string | null>> {
    if (attachmentIds.length === 0) {
      return new Map();
    }

    const storedAttachments =
      await this.workspaceOrmManager.executeInWorkspaceContext(
        async () =>
          this.workspaceOrmManager
            .getRepositoryWithoutPermissionChecks<AttachmentWorkspaceEntity>(
              'attachment',
            )
            .find({
              where: { id: In(attachmentIds) },
              select: { id: true, targetMessageId: true },
              withDeleted: true,
            }),
        buildSystemAuthContext(workspaceId),
        { lite: true },
      );

    return new Map(
      storedAttachments.map(({ id, targetMessageId }) => [id, targetMessageId]),
    );
  }
}
