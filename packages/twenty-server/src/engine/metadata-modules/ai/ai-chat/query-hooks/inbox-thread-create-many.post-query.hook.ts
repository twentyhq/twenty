import { Injectable } from '@nestjs/common';

import { type WorkspacePostQueryHookInstance } from 'src/engine/api/graphql/workspace-query-runner/workspace-query-hook/interfaces/workspace-query-hook.interface';

import { WorkspaceQueryHook } from 'src/engine/api/graphql/workspace-query-runner/workspace-query-hook/decorators/workspace-query-hook.decorator';
import { WorkspaceQueryHookType } from 'src/engine/api/graphql/workspace-query-runner/workspace-query-hook/types/workspace-query-hook.type';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';

@Injectable()
@WorkspaceQueryHook({
  key: `inboxThread.createMany`,
  type: WorkspaceQueryHookType.POST_HOOK,
})
export class InboxThreadCreateManyPostQueryHook implements WorkspacePostQueryHookInstance {
  constructor(private readonly threadService: InboxThreadService) {}

  async execute(
    authContext: WorkspaceAuthContext,
    _objectName: string,
    payload: Pick<InboxThreadWorkspaceEntity, 'id'>[],
  ): Promise<void> {
    await this.threadService.assignCreatedThreadsToCreator({
      authContext,
      threadIds: payload.map((thread) => thread.id),
    });
  }
}
