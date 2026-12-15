import { Injectable, Logger } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import {
  type ExtendedUIMessagePart,
  getAgentChatPreviewPlainText,
  getAgentChatReferencePreviewText,
} from 'twenty-shared/ai';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { WorkspaceNotFoundDefaultError } from 'src/engine/core-modules/workspace/workspace.exception';
import { findAwaitingCallText } from 'src/engine/metadata-modules/ai/ai-chat/utils/find-awaiting-call-text.util';
import { findLastMessageText } from 'src/engine/metadata-modules/ai/ai-chat/utils/find-last-message-text.util';
import { formatErrorWithCause } from 'src/utils/format-error-with-cause.util';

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

    const assistantDisplayName =
      await this.getAssistantDisplayNameOrThrow(workspaceId);

    try {
      return getAgentChatPreviewPlainText({ markdown, assistantDisplayName });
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

    if (!isDefined(awaitingCallText)) {
      return null;
    }

    return this.fromText({ workspaceId, text: awaitingCallText });
  }

  async fromText({
    workspaceId,
    text,
  }: {
    workspaceId: string;
    text: string;
  }): Promise<string> {
    return getAgentChatReferencePreviewText({
      text,
      assistantDisplayName:
        await this.getAssistantDisplayNameOrThrow(workspaceId),
    });
  }

  private async getAssistantDisplayNameOrThrow(
    workspaceId: string,
  ): Promise<string> {
    const workspace = await this.coreEntityCacheService.get(
      'workspaceEntity',
      workspaceId,
    );

    assertIsDefinedOrThrow(workspace, WorkspaceNotFoundDefaultError);

    return workspace.aiChatAssistantProfile.displayName;
  }
}
