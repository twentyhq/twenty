import { UseFilters, UseGuards, UseInterceptors } from '@nestjs/common';
import { Args, Int, Mutation } from '@nestjs/graphql';

import { isUndefined } from '@sniptt/guards';
import GraphQLJSON from 'graphql-type-json';
import { PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { type ObjectRecordFilter } from 'src/engine/api/graphql/workspace-query-builder/interfaces/object-record.interface';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { AuthContext } from 'src/engine/decorators/auth/auth-context.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { InboxThreadFilterService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-filter.service';
import { InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { AiGraphqlApiExceptionInterceptor } from 'src/engine/metadata-modules/ai/interceptors/ai-graphql-api-exception.interceptor';

@UseGuards(
  AccessPolicyGuard({
    authPrincipals: {
      userSession: {
        standard: true,
        impersonated: true,
        playground: true,
        workspaceAgnostic: false,
      },
      apiKey: false,
      oauthClient: { withUser: true, withoutUser: false },
      application: { withUser: true, withoutUser: false },
    },
    requiredFeatureFlags: [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED],
    requiredPermissionFlags: [PermissionFlagType.AI],
  }),
)
@UseInterceptors(AiGraphqlApiExceptionInterceptor)
@UseFilters(AuthGraphqlApiExceptionFilter)
@MetadataResolver()
export class InboxThreadBulkActionResolver {
  constructor(
    private readonly threadFilterService: InboxThreadFilterService,
    private readonly threadService: InboxThreadService,
  ) {}

  @Mutation(() => Int, {
    description: 'Assigns matching threads and returns the number skipped.',
  })
  async assignInboxThreadsByFilter(
    @Args('filter', { type: () => GraphQLJSON })
    filter: Partial<ObjectRecordFilter>,
    @Args('assigneeWorkspaceMemberId', {
      type: () => UUIDScalarType,
      nullable: true,
    })
    assigneeWorkspaceMemberId: string | null | undefined,
    @AuthContext() authContext: UserWorkspaceAuthContext,
  ): Promise<number> {
    if (isUndefined(assigneeWorkspaceMemberId)) {
      throw new AiException(
        'Assignee must be a workspace member id, or null to unassign',
        AiExceptionCode.INVALID_CHAT_THREAD_ASSIGNEE,
      );
    }

    return this.threadFilterService.processBatchesOrThrow({
      authContext,
      filter,
      processBatch: (threadIds) =>
        this.threadService.assignBatch({
          authContext,
          threadIds,
          assigneeWorkspaceMemberId,
        }),
    });
  }
}
