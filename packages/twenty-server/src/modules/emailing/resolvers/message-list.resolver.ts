import { UseFilters, UseGuards, UsePipes } from '@nestjs/common';
import { Args, Mutation } from '@nestjs/graphql';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { getWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { AuthUserWorkspaceId } from 'src/engine/decorators/auth/auth-user-workspace-id.decorator';
import { PermissionsGraphqlApiExceptionFilter } from 'src/engine/permissions/utils/permissions-graphql-api-exception.filter';
import { DuplicatedMessageListDTO } from 'src/modules/emailing/dtos/duplicated-message-list.dto';
import { TriggerAddPeopleToMessageListJobResultDTO } from 'src/modules/emailing/dtos/trigger-add-people-to-message-list-job-result.dto';
import { TriggerAddPeopleToMessageListJobInput } from 'src/modules/emailing/dtos/trigger-add-people-to-message-list-job.input';
import { AddPeopleToMessageListJobService } from 'src/modules/emailing/services/add-people-to-message-list-job.service';
import { MessageListDuplicationService } from 'src/modules/emailing/services/message-list-duplication.service';
import { MessageListGraphqlApiExceptionFilter } from 'src/modules/emailing/utils/message-list-graphql-api-exception.filter';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { ADD_PEOPLE_TO_MESSAGE_LIST_ACCESS_POLICY } from 'src/modules/emailing/constants/add-people-to-message-list-access-policy.constant';
import { MESSAGE_LIST_DUPLICATE_ACCESS_POLICY } from 'src/modules/emailing/constants/message-list-duplicate-access-policy.constant';

@MetadataResolver()
@UseFilters(
  MessageListGraphqlApiExceptionFilter,
  PermissionsGraphqlApiExceptionFilter,
  AuthGraphqlApiExceptionFilter,
)
@UsePipes(ResolverValidationPipe)
export class MessageListResolver {
  constructor(
    private readonly messageListDuplicationService: MessageListDuplicationService,
    private readonly addPeopleToMessageListJobService: AddPeopleToMessageListJobService,
  ) {}

  @Mutation(() => DuplicatedMessageListDTO)
  @UseGuards(AccessPolicyGuard(MESSAGE_LIST_DUPLICATE_ACCESS_POLICY))
  async duplicateMessageList(
    @Args('id', { type: () => UUIDScalarType }) id: string,
    @AuthUserWorkspaceId() userWorkspaceId: string,
  ): Promise<DuplicatedMessageListDTO> {
    const authContext = getWorkspaceAuthContext();

    return this.messageListDuplicationService.duplicateMessageList({
      messageListId: id,
      userWorkspaceId,
      authContext,
    });
  }

  @Mutation(() => TriggerAddPeopleToMessageListJobResultDTO)
  @UseGuards(AccessPolicyGuard(ADD_PEOPLE_TO_MESSAGE_LIST_ACCESS_POLICY))
  async triggerAddPeopleToMessageListJob(
    @Args('input') input: TriggerAddPeopleToMessageListJobInput,
  ): Promise<TriggerAddPeopleToMessageListJobResultDTO> {
    return this.addPeopleToMessageListJobService.triggerAddPeopleToMessageListJob(
      { ...input, authContext: getWorkspaceAuthContext() },
    );
  }
}
