import { UseGuards } from '@nestjs/common';
import { Parent, ResolveField, Resolver } from '@nestjs/graphql';

import { FileFolder } from 'twenty-shared/types';

import { FileUrlService } from 'src/engine/core-modules/file/file-url/file-url.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { InboxMessagePartDTO } from 'src/engine/metadata-modules/ai/ai-agent-execution/dtos/inbox-message-part.dto';
import { InboxMessagePartWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-message-part.workspace-entity';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';

@Resolver(() => InboxMessagePartDTO)
export class InboxMessagePartResolver {
  constructor(private readonly fileUrlService: FileUrlService) {}

  @ResolveField(() => Date)
  @UseGuards(NoPermissionGuard)
  createdAt(@Parent() part: InboxMessagePartWorkspaceEntity): Date {
    return new Date(part.createdAt);
  }

  @ResolveField(() => String, { nullable: true })
  @UseGuards(NoPermissionGuard)
  async fileUrl(
    @Parent() part: InboxMessagePartWorkspaceEntity,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<string | null> {
    if (!part.fileId) {
      return null;
    }

    return this.fileUrlService.signFileByIdUrl({
      fileId: part.fileId,
      workspaceId: workspace.id,
      fileFolder: FileFolder.AgentChat,
    });
  }

  @ResolveField(() => String, { nullable: true })
  @UseGuards(NoPermissionGuard)
  fileMediaType(
    @Parent() part: InboxMessagePartWorkspaceEntity,
  ): string | null {
    return part.file?.mimeType ?? null;
  }
}
