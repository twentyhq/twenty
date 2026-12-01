import { Injectable, Logger } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import {
  type ExtendedUIMessagePart,
  getAgentChatPreviewPlainText,
  getChatReferencePlainText,
} from 'twenty-shared/ai';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { WorkspaceNotFoundDefaultError } from 'src/engine/core-modules/workspace/workspace.exception';
import { findAwaitingCallText } from 'src/engine/metadata-modules/ai/ai-chat/utils/find-awaiting-call-text.util';
import { findLastMessageText } from 'src/engine/metadata-modules/ai/ai-chat/utils/find-last-message-text.util';
import { formatErrorWithCause } from 'src/engine/metadata-modules/ai/ai-chat/utils/format-error-with-cause.util';

@Injectable()
export class InboxThreadLastMessageTextService {
  private readonly logger = new Logger(InboxThreadLastMessageTextService.name);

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

    try {
      return getAgentChatPreviewPlainText({
        markdown,
        assistantDisplayName: workspace.aiChatAssistantProfile.displayName,
      });
    } catch (error) {
      this.logger.warn(
        `Could not build an inbox thread preview in workspace ${workspaceId}: ${formatErrorWithCause(error)}`,
      );

      return null;
    }
  }

  async fromReplyParts({
    workspaceId,
    replyParts,
  }: {
    workspaceId: string;
    replyParts: ExtendedUIMessagePart[];
  }): Promise<string | null> {
    const replyMarkdown = findLastMessageText(replyParts);

    if (isDefined(replyMarkdown)) {
      return this.toPlainText({ workspaceId, markdown: replyMarkdown });
    }

    // a turn that only waits on the member still needs a preview in chat lists
    const awaitingCallText = findAwaitingCallText(replyParts);

    return isDefined(awaitingCallText)
      ? getChatReferencePlainText(awaitingCallText).replace(/\s+/g, ' ').trim()
      : null;
  }
}
