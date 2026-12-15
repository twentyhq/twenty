import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { InboxChannelRoleEntity } from 'src/engine/metadata-modules/inbox-channel/entities/inbox-channel-role.entity';
import {
  FlatDeleteInboxChannelRoleAction,
  UniversalDeleteInboxChannelRoleAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/inbox-channel-role/types/workspace-migration-inbox-channel-role-action.type';
import {
  WorkspaceMigrationActionRunnerArgs,
  WorkspaceMigrationActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class DeleteInboxChannelRoleActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'delete',
  'agentChatChannelRole',
) {
  constructor() {
    super();
  }

  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalDeleteInboxChannelRoleAction>,
  ): Promise<FlatDeleteInboxChannelRoleAction> {
    return this.transpileUniversalDeleteActionToFlatDeleteAction(context);
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatDeleteInboxChannelRoleAction>,
  ): Promise<void> {
    const { flatAction, queryRunner, workspaceId } = context;

    const inboxChannelRoleRepository =
      queryRunner.manager.getRepository<InboxChannelRoleEntity>(
        InboxChannelRoleEntity,
      );

    await inboxChannelRoleRepository.delete({
      id: flatAction.entityId,
      workspaceId,
    });
  }

  async executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<FlatDeleteInboxChannelRoleAction>,
  ): Promise<void> {
    return;
  }
}
