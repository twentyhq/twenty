import { UseGuards } from '@nestjs/common';
import { Parent, ResolveField, Resolver } from '@nestjs/graphql';
import { isDefined } from 'twenty-shared/utils';
import { InboxMessageDTO } from 'src/engine/metadata-modules/ai/ai-agent-execution/dtos/inbox-message.dto';
import { type InboxMessageWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-message.workspace-entity';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';

@Resolver(() => InboxMessageDTO)
export class InboxMessageResolver {
  @ResolveField(() => Date)
  @UseGuards(NoPermissionGuard)
  createdAt(@Parent() message: InboxMessageWorkspaceEntity): Date {
    return new Date(message.createdAt);
  }

  @ResolveField(() => Date, { nullable: true })
  @UseGuards(NoPermissionGuard)
  processedAt(@Parent() message: InboxMessageWorkspaceEntity): Date | null {
    return isDefined(message.processedAt)
      ? new Date(message.processedAt)
      : null;
  }
}
