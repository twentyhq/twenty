import { Injectable } from '@nestjs/common';

import { FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED } from 'twenty-shared/constants';
import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { type ObjectRecord } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { In } from 'typeorm';

import { RecordReadCustomPermissionHandler } from 'src/engine/permissions/record-read-custom-permissions/decorators/record-read-custom-permission-handler.decorator';
import {
  type RecordReadCustomPermissionEventsInput,
  type RecordReadCustomPermissionHandlerService,
} from 'src/engine/permissions/record-read-custom-permissions/types/record-read-custom-permission-handler-service.type';
import { type ChannelContentViewer } from 'src/engine/permissions/record-read-custom-permissions/types/channel-content-viewer.type';
import { buildChannelContentViewerFromAuthContext } from 'src/engine/permissions/record-read-custom-permissions/utils/build-channel-content-viewer-from-auth-context.util';
import { redactChannelContentInEvents } from 'src/engine/permissions/record-read-custom-permissions/utils/redact-channel-content-in-events.util';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { isChannelVisibilityEnforcedByPrincipalBaseAccessRole } from 'src/engine/permissions/channel-visibility/utils/is-channel-visibility-enforced-by-principal-base-access-role.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type AttachmentWorkspaceEntity } from 'src/modules/attachment/standard-objects/attachment.workspace-entity';
import { MessageReadCustomPermissionHandlerService } from 'src/engine/permissions/record-read-custom-permissions/handlers/message/message-read-custom-permission-handler.service';

const RESTRICTED_ATTACHMENT_FIELD_NAMES = ['name', 'fullPath', 'file'];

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
  }: {
    records: ObjectRecord[];
    authContext: WorkspaceAuthContext;
  }): Promise<void> {
    if (isChannelVisibilityEnforcedByPrincipalBaseAccessRole(authContext)) {
      return;
    }

    await this.redactRecords({
      records,
      viewer: buildChannelContentViewerFromAuthContext(authContext),
    });
  }

  public async applyToEvents<TEvent extends ObjectRecordEvent>({
    events,
    permissionsPrincipals,
  }: RecordReadCustomPermissionEventsInput<TEvent>): Promise<TEvent[]> {
    return redactChannelContentInEvents({
      events,
      permissionsPrincipals,
      redactRecords: (args) =>
        this.redactRecords({
          ...args,
          shouldRedactUnresolvedAttachments: true,
        }),
    });
  }

  private async redactRecords({
    records,
    viewer,
    shouldRedactUnresolvedAttachments = false,
  }: {
    records: ObjectRecord[];
    viewer: ChannelContentViewer;
    shouldRedactUnresolvedAttachments?: boolean;
  }): Promise<void> {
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
      await this.workspaceCacheService.getOrRecompute(viewer.workspaceId, [
        'flatFieldMetadataMaps',
      ]);

    if (
      !isDefined(
        flatFieldMetadataMaps.byUniversalIdentifier[
          STANDARD_OBJECTS.attachment.fields.targetMessage.universalIdentifier
        ],
      )
    ) {
      return;
    }

    const { targetMessageIdByAttachment, unresolvedAttachments } =
      await this.findTargetMessageIds({
        attachments: restrictableAttachments,
        workspaceId: viewer.workspaceId,
      });

    const { fullyVisibleMessageIds } =
      targetMessageIdByAttachment.size > 0
        ? await this.messageReadCustomPermissionHandlerService.findVisibleMessageIds(
            {
              messageIds: [...targetMessageIdByAttachment.values()],
              viewer,
            },
          )
        : { fullyVisibleMessageIds: new Set<string>() };

    for (const attachment of restrictableAttachments) {
      const targetMessageId = targetMessageIdByAttachment.get(attachment);
      const isRestricted = isDefined(targetMessageId)
        ? !fullyVisibleMessageIds.has(targetMessageId)
        : shouldRedactUnresolvedAttachments &&
          unresolvedAttachments.has(attachment);

      if (!isRestricted) {
        continue;
      }

      if ('name' in attachment) {
        attachment.name = FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED;
      }

      if ('fullPath' in attachment) {
        attachment.fullPath = FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED;
      }

      if ('file' in attachment) {
        attachment.file = [];
      }
    }
  }

  private async findTargetMessageIds({
    attachments,
    workspaceId,
  }: {
    attachments: ObjectRecord[];
    workspaceId: string;
  }): Promise<{
    targetMessageIdByAttachment: Map<ObjectRecord, string>;
    unresolvedAttachments: Set<ObjectRecord>;
  }> {
    const targetMessageIdByAttachment = new Map<ObjectRecord, string>();
    const attachmentsToLookUp = attachments.filter(
      (attachment) => !('targetMessageId' in attachment),
    );

    for (const attachment of attachments) {
      if (
        'targetMessageId' in attachment &&
        isDefined(attachment.targetMessageId)
      ) {
        targetMessageIdByAttachment.set(attachment, attachment.targetMessageId);
      }
    }

    if (attachmentsToLookUp.length === 0) {
      return { targetMessageIdByAttachment, unresolvedAttachments: new Set() };
    }

    const storedAttachments =
      await this.workspaceOrmManager.executeInWorkspaceContext(
        async () =>
          this.workspaceOrmManager
            .getRepositoryWithoutPermissionChecks<AttachmentWorkspaceEntity>(
              'attachment',
            )
            .find({
              where: {
                id: In([...new Set(attachmentsToLookUp.map(({ id }) => id))]),
              },
              select: { id: true, targetMessageId: true },
              withDeleted: true,
            }),
        buildSystemAuthContext(workspaceId),
        { lite: true },
      );

    const storedAttachmentById = new Map(
      storedAttachments.map((storedAttachment) => [
        storedAttachment.id,
        storedAttachment,
      ]),
    );
    const unresolvedAttachments = new Set<ObjectRecord>();

    for (const attachment of attachmentsToLookUp) {
      const storedAttachment = storedAttachmentById.get(attachment.id);

      if (!isDefined(storedAttachment)) {
        unresolvedAttachments.add(attachment);
      } else if (isDefined(storedAttachment.targetMessageId)) {
        targetMessageIdByAttachment.set(
          attachment,
          storedAttachment.targetMessageId,
        );
      }
    }

    return { targetMessageIdByAttachment, unresolvedAttachments };
  }
}
