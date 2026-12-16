import {
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import { Args, Mutation } from '@nestjs/graphql';

import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthWorkspaceMemberId } from 'src/engine/decorators/auth/auth-workspace-member-id.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { LegacyAddInboxThreadParticipantsInputDTO } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-add-inbox-thread-participants.input';
import { LegacyInboxThreadParticipantDTO } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-thread-participant.dto';
import { LEGACY_INBOX_ACTION } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-action.enum';
import { AddInboxThreadParticipantsInputDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/add-inbox-thread-participants.input';
import { InboxThreadParticipantDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-thread-participant.dto';
import { InboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-action.enum';
import { InboxDeliveryReason } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-delivery-reason.enum';
import { InboxDeliveryService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-delivery.service';
import { InboxThreadTriageService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-triage.service';
import { type InboxThreadAccessArgs } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-access-args.type';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { AiGraphqlApiExceptionInterceptor } from 'src/engine/metadata-modules/ai/interceptors/ai-graphql-api-exception.interceptor';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';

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
    requiredPermissionFlags: [PermissionFlagType.AI],
  }),
)
@UsePipes(ResolverValidationPipe)
@UseInterceptors(AiGraphqlApiExceptionInterceptor)
@UseFilters(AuthGraphqlApiExceptionFilter)
@MetadataResolver(() => InboxThreadParticipantDTO)
export class InboxThreadParticipantResolver {
  constructor(
    private readonly triageService: InboxThreadTriageService,
    private readonly inboxDeliveryService: InboxDeliveryService,
  ) {}

  @Mutation(() => [InboxThreadParticipantDTO])
  async updateInboxConversationState(
    @Args('threadIds', { type: () => [UUIDScalarType] }) threadIds: string[],
    @Args('action', { type: () => InboxAction })
    action: InboxAction,
    @Args('snoozedUntil', { type: () => Date, nullable: true })
    snoozedUntil: Date | null,
    @AuthWorkspaceMemberId() workspaceMemberId: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<InboxThreadParticipantDTO[]> {
    return this.updateConversationState({
      threadIds,
      action,
      snoozedUntil,
      workspaceMemberId,
      workspaceId,
    });
  }

  @Mutation(() => [UUIDScalarType])
  async addInboxConversationParticipants(
    @Args('input')
    { threadId, workspaceMemberIds }: AddInboxThreadParticipantsInputDTO,
    @AuthWorkspaceMemberId() workspaceMemberId: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<string[]> {
    return this.addParticipants({
      threadId,
      workspaceMemberIds,
      workspaceMemberId,
      workspaceId,
    });
  }

  @Mutation(() => [LegacyInboxThreadParticipantDTO], {
    deprecationReason: 'Use updateInboxConversationState instead.',
  })
  updateAgentChatThreadInboxState(
    @Args('threadIds', { type: () => [UUIDScalarType] }) threadIds: string[],
    @Args('action', { type: () => LEGACY_INBOX_ACTION })
    action: InboxAction,
    @Args('snoozedUntil', { type: () => Date, nullable: true })
    snoozedUntil: Date | null,
    @AuthWorkspaceMemberId() workspaceMemberId: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<LegacyInboxThreadParticipantDTO[]> {
    return this.updateConversationState({
      threadIds,
      action,
      snoozedUntil,
      workspaceMemberId,
      workspaceId,
    });
  }

  @Mutation(() => [UUIDScalarType], {
    deprecationReason: 'Use addInboxConversationParticipants instead.',
  })
  addAgentChatThreadParticipants(
    @Args('input')
    { threadId, workspaceMemberIds }: LegacyAddInboxThreadParticipantsInputDTO,
    @AuthWorkspaceMemberId() workspaceMemberId: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<string[]> {
    return this.addParticipants({
      threadId,
      workspaceMemberIds,
      workspaceMemberId,
      workspaceId,
    });
  }

  private async updateConversationState({
    action,
    snoozedUntil,
    ...input
  }: Parameters<InboxThreadTriageService['updateInboxState']>[0]) {
    if (
      action === InboxAction.SNOOZE &&
      (!isDefined(snoozedUntil) || snoozedUntil.getTime() <= Date.now())
    ) {
      throw new AiException(
        'Snooze time must be in the future',
        AiExceptionCode.INVALID_CHAT_THREAD_SNOOZE_TIME,
      );
    }

    return this.triageService.updateInboxState({
      ...input,
      action,
      snoozedUntil: snoozedUntil ?? null,
    });
  }

  private addParticipants(
    input: InboxThreadAccessArgs &
      Pick<AddInboxThreadParticipantsInputDTO, 'workspaceMemberIds'>,
  ) {
    return this.inboxDeliveryService.deliverThreadToMemberInboxes({
      ...input,
      reason: InboxDeliveryReason.RECIPIENT,
    });
  }
}
