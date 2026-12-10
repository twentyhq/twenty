import { type WorkspacePreQueryHookInstance } from 'src/engine/api/graphql/workspace-query-runner/workspace-query-hook/interfaces/workspace-query-hook.interface';
import { type CreateOneResolverArgs } from 'src/engine/api/graphql/workspace-resolver-builder/interfaces/workspace-resolvers-builder.interface';
import { WorkspaceQueryHook } from 'src/engine/api/graphql/workspace-query-runner/workspace-query-hook/decorators/workspace-query-hook.decorator';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { CallObjectIdentityService } from 'src/modules/call/query-hooks/services/call-object-identity.service';
import { applyManuallyAssignedDefault } from 'src/modules/match-participant/utils/apply-manually-assigned-default.util';

@WorkspaceQueryHook('callTarget.createOne')
export class CallTargetCreateOnePreQueryHook implements WorkspacePreQueryHookInstance {
  constructor(
    private readonly callObjectIdentityService: CallObjectIdentityService,
  ) {}

  async execute(
    authContext: WorkspaceAuthContext,
    _objectName: string,
    payload: CreateOneResolverArgs,
  ): Promise<CreateOneResolverArgs> {
    const isStandardCallObject =
      await this.callObjectIdentityService.isStandardCallObject({
        workspaceId: authContext.workspace.id,
        nameSingular: 'callTarget',
      });

    if (!isStandardCallObject) {
      return payload;
    }

    return {
      ...payload,
      data: applyManuallyAssignedDefault(payload.data),
    };
  }
}
