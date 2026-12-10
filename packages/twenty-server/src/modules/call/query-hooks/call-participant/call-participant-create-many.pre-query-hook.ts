import { type WorkspacePreQueryHookInstance } from 'src/engine/api/graphql/workspace-query-runner/workspace-query-hook/interfaces/workspace-query-hook.interface';
import { type CreateManyResolverArgs } from 'src/engine/api/graphql/workspace-resolver-builder/interfaces/workspace-resolvers-builder.interface';
import { WorkspaceQueryHook } from 'src/engine/api/graphql/workspace-query-runner/workspace-query-hook/decorators/workspace-query-hook.decorator';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { CallObjectIdentityService } from 'src/modules/call/query-hooks/services/call-object-identity.service';
import { applyCanonicalCallParticipantHandle } from 'src/modules/call/query-hooks/utils/apply-canonical-call-participant-handle.util';

@WorkspaceQueryHook('callParticipant.createMany')
export class CallParticipantCreateManyPreQueryHook implements WorkspacePreQueryHookInstance {
  constructor(
    private readonly callObjectIdentityService: CallObjectIdentityService,
  ) {}

  async execute(
    authContext: WorkspaceAuthContext,
    _objectName: string,
    payload: CreateManyResolverArgs,
  ): Promise<CreateManyResolverArgs> {
    const isStandardCallObject =
      await this.callObjectIdentityService.isStandardCallObject({
        workspaceId: authContext.workspace.id,
        nameSingular: 'callParticipant',
      });

    if (!isStandardCallObject) {
      return payload;
    }

    return {
      ...payload,
      data: payload.data.map(applyCanonicalCallParticipantHandle),
    };
  }
}
