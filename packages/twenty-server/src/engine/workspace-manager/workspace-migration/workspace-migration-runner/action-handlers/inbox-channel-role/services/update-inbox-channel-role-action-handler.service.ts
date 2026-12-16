import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { InboxChannelRoleEntity } from 'src/engine/metadata-modules/inbox-channel/entities/inbox-channel-role.entity';
import { resolveUniversalUpdateRelationIdentifiersToIds } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-update-relation-identifiers-to-ids.util';
import {
  FlatUpdateInboxChannelRoleAction,
  UniversalUpdateInboxChannelRoleAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/inbox-channel-role/types/workspace-migration-inbox-channel-role-action.type';
import {
  WorkspaceMigrationActionRunnerArgs,
  WorkspaceMigrationActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class UpdateInboxChannelRoleActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'update',
  'agentChatChannelRole',
) {
  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalUpdateInboxChannelRoleAction>,
  ): Promise<FlatUpdateInboxChannelRoleAction> {
    const { action, allFlatEntityMaps } = context;

    const flatInboxChannelRole = findFlatEntityByUniversalIdentifierOrThrow({
      flatEntityMaps: allFlatEntityMaps.flatAgentChatChannelRoleMaps,
      universalIdentifier: action.universalIdentifier,
    });

    const update = resolveUniversalUpdateRelationIdentifiersToIds({
      metadataName: 'agentChatChannelRole',
      universalUpdate: action.update,
      allFlatEntityMaps,
    });

    return {
      type: 'update',
      metadataName: 'agentChatChannelRole',
      entityId: flatInboxChannelRole.id,
      update,
    };
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatUpdateInboxChannelRoleAction>,
  ): Promise<void> {
    const { flatAction, queryRunner, workspaceId } = context;
    const { entityId, update } = flatAction;

    const inboxChannelRoleRepository =
      queryRunner.manager.getRepository<InboxChannelRoleEntity>(
        InboxChannelRoleEntity,
      );

    await inboxChannelRoleRepository.update(
      { id: entityId, workspaceId },
      update,
    );
  }

  async executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<FlatUpdateInboxChannelRoleAction>,
  ): Promise<void> {
    return;
  }
}
