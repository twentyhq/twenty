import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { getAgentChatPreviewPlainText } from 'twenty-shared/ai';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { WorkspaceNotFoundDefaultError } from 'src/engine/core-modules/workspace/workspace.exception';

@Injectable()
export class InboxThreadLastMessageTextService {
  constructor(
    private readonly coreEntityCacheService: CoreEntityCacheService,
  ) {}

  async toPlainText({
    workspaceId,
    markdown,
  }: {
    workspaceId: string;
    markdown: string | null;
  }): Promise<string | null> {
    if (!isNonEmptyString(markdown)) {
      return null;
    }

    const workspace = await this.coreEntityCacheService.get(
      'workspaceEntity',
      workspaceId,
    );

    assertIsDefinedOrThrow(workspace, WorkspaceNotFoundDefaultError);

    return getAgentChatPreviewPlainText({
      markdown,
      assistantDisplayName: workspace.aiChatAssistantProfile.displayName,
    });
  }
}
