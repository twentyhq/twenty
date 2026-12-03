import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import {
  FlatDeleteAgentChatChannelRoleAction,
  UniversalDeleteAgentChatChannelRoleAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/agent-chat-channel-role/types/workspace-migration-agent-chat-channel-role-action.type';
import { WorkspaceMigrationActionRunnerArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class DeleteAgentChatChannelRoleActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'delete',
  'agentChatChannelRole',
) {
  constructor() {
    super();
  }

  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalDeleteAgentChatChannelRoleAction>,
  ): Promise<FlatDeleteAgentChatChannelRoleAction> {
    return this.transpileUniversalDeleteActionToFlatDeleteAction(context);
  }
}
