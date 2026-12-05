import { type WorkspacePreQueryHookInstance } from 'src/engine/api/graphql/workspace-query-runner/workspace-query-hook/interfaces/workspace-query-hook.interface';
import { type CreateOneResolverArgs } from 'src/engine/api/graphql/workspace-resolver-builder/interfaces/workspace-resolvers-builder.interface';

import { WorkspaceQueryHook } from 'src/engine/api/graphql/workspace-query-runner/workspace-query-hook/decorators/workspace-query-hook.decorator';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { assignCreatorAsThreadOwner } from 'src/engine/metadata-modules/ai/ai-chat/utils/assign-creator-as-thread-owner.util';

@WorkspaceQueryHook('inboxThread.createOne')
export class InboxThreadCreateOnePreQueryHook implements WorkspacePreQueryHookInstance {
  async execute(
    authContext: WorkspaceAuthContext,
    _objectName: string,
    payload: CreateOneResolverArgs,
  ): Promise<CreateOneResolverArgs> {
    if (payload.upsert === true) {
      return payload;
    }

    return {
      ...payload,
      data: assignCreatorAsThreadOwner({ data: payload.data, authContext }),
    };
  }
}
