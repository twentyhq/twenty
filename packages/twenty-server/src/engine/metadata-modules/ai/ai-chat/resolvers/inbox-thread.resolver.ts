import { UseGuards } from '@nestjs/common';
import { Float, Parent, ResolveField } from '@nestjs/graphql';

import { isDefined } from 'twenty-shared/utils';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { toDisplayCredits } from 'src/engine/core-modules/usage/utils/to-display-credits.util';
import { InboxThreadDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-thread.dto';
import { InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';

@MetadataResolver(() => InboxThreadDTO)
export class InboxThreadResolver {
  @ResolveField(() => Date)
  @UseGuards(NoPermissionGuard)
  createdAt(@Parent() thread: InboxThreadWorkspaceEntity): Date {
    return new Date(thread.createdAt);
  }

  @ResolveField(() => Date)
  @UseGuards(NoPermissionGuard)
  updatedAt(@Parent() thread: InboxThreadWorkspaceEntity): Date {
    return new Date(thread.updatedAt);
  }

  @ResolveField(() => Date, { nullable: true })
  @UseGuards(NoPermissionGuard)
  deletedAt(@Parent() thread: InboxThreadWorkspaceEntity): Date | null {
    return isDefined(thread.deletedAt) ? new Date(thread.deletedAt) : null;
  }

  @ResolveField(() => Float)
  @UseGuards(NoPermissionGuard)
  totalInputCredits(@Parent() thread: InboxThreadWorkspaceEntity): number {
    return toDisplayCredits(Number(thread.totalInputCredits));
  }

  @ResolveField(() => Float)
  @UseGuards(NoPermissionGuard)
  totalOutputCredits(@Parent() thread: InboxThreadWorkspaceEntity): number {
    return toDisplayCredits(Number(thread.totalOutputCredits));
  }
}
