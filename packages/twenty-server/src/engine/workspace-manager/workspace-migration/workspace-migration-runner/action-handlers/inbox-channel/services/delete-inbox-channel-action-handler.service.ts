import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { InboxChannelEntity } from 'src/engine/metadata-modules/inbox-channel/entities/inbox-channel.entity';
import {
  FlatDeleteInboxChannelAction,
  UniversalDeleteInboxChannelAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/inbox-channel/types/workspace-migration-inbox-channel-action.type';
import {
  WorkspaceMigrationActionRunnerArgs,
  WorkspaceMigrationActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class DeleteInboxChannelActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'delete',
  'agentChatChannel',
) {
  constructor() {
    super();
  }

  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalDeleteInboxChannelAction>,
  ): Promise<FlatDeleteInboxChannelAction> {
    return this.transpileUniversalDeleteActionToFlatDeleteAction(context);
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatDeleteInboxChannelAction>,
  ): Promise<void> {
    const { flatAction, queryRunner, workspaceId } = context;

    const inboxChannelRepository =
      queryRunner.manager.getRepository<InboxChannelEntity>(InboxChannelEntity);

    await inboxChannelRepository.delete({
      id: flatAction.entityId,
      workspaceId,
    });
  }

  async executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<FlatDeleteInboxChannelAction>,
  ): Promise<void> {
    return;
  }
}
