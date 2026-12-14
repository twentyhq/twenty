import { UseFilters, UseGuards, UseInterceptors } from '@nestjs/common';
import { Query } from '@nestjs/graphql';

import { PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { InboxAttentionDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-attention.dto';
import { InboxAttentionService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-attention.service';
import { getAgentInboxCallerAuthContextOrThrow } from 'src/engine/metadata-modules/ai/ai-chat/utils/get-agent-inbox-caller-auth-context-or-throw.util';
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
@MetadataResolver(() => InboxAttentionDTO)
export class InboxAttentionResolver {
  constructor(private readonly inboxAttentionService: InboxAttentionService) {}

  @Query(() => InboxAttentionDTO)
  async inboxAttention(): Promise<InboxAttentionDTO> {
    return this.inboxAttentionService.findInboxAttention({
      authContext: getAgentInboxCallerAuthContextOrThrow(),
    });
  }
}
