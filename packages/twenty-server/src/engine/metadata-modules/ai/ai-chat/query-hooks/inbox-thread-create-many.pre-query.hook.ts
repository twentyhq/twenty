import { type WorkspacePreQueryHookInstance } from 'src/engine/api/graphql/workspace-query-runner/workspace-query-hook/interfaces/workspace-query-hook.interface';
import { type CreateManyResolverArgs } from 'src/engine/api/graphql/workspace-resolver-builder/interfaces/workspace-resolvers-builder.interface';

import { WorkspaceQueryHook } from 'src/engine/api/graphql/workspace-query-runner/workspace-query-hook/decorators/workspace-query-hook.decorator';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { assignCreatorAsThreadOwner } from 'src/engine/metadata-modules/ai/ai-chat/utils/assign-creator-as-thread-owner.util';

@WorkspaceQueryHook('inboxThread.createMany')
export class InboxThreadCreateManyPreQueryHook implements WorkspacePreQueryHookInstance {
  async execute(
    authContext: WorkspaceAuthContext,
    _objectName: string,
    payload: CreateManyResolverArgs,
  ): Promise<CreateManyResolverArgs> {
    if (payload.upsert === true) {
      return payload;
    }

    return {
      ...payload,
      data: payload.data.map((data) =>
        assignCreatorAsThreadOwner({ data, authContext }),
      ),
    };
  }
}
