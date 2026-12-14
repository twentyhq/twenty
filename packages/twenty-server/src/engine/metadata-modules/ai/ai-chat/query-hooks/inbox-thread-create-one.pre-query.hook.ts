import { Injectable } from '@nestjs/common';

import { type WorkspacePreQueryHookInstance } from 'src/engine/api/graphql/workspace-query-runner/workspace-query-hook/interfaces/workspace-query-hook.interface';
import { type CreateOneResolverArgs } from 'src/engine/api/graphql/workspace-resolver-builder/interfaces/workspace-resolvers-builder.interface';

import { WorkspaceQueryHook } from 'src/engine/api/graphql/workspace-query-runner/workspace-query-hook/decorators/workspace-query-hook.decorator';
import { type RecordInput } from 'src/engine/core-modules/actor/services/actor-from-auth-context.service';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { AgentChatThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread.service';

@Injectable()
@WorkspaceQueryHook('inboxThread.createOne')
export class InboxThreadCreateOnePreQueryHook implements WorkspacePreQueryHookInstance {
  constructor(private readonly threadService: AgentChatThreadService) {}

  async execute(
    authContext: WorkspaceAuthContext,
    _objectName: string,
    payload: CreateOneResolverArgs<RecordInput>,
  ): Promise<CreateOneResolverArgs<RecordInput>> {
    const [data] = await this.threadService.defaultCreatedThreadsOwnerToCreator(
      {
        authContext,
        records: [payload.data],
        isUpsert: payload.upsert ?? false,
      },
    );

    return { ...payload, data };
  }
}
