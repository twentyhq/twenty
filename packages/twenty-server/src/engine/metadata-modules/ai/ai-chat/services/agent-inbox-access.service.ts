import { Injectable } from '@nestjs/common';

import { InboxSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-sharing.service';
import { type AgentInboxCallerAuthContext } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-inbox-caller-auth-context.type';

@Injectable()
export class AgentInboxAccessService {
  constructor(private readonly sharingService: InboxSharingService) {}

  async assertThreadIsWritableOrThrow({
    authContext,
    threadId,
  }: {
    authContext: AgentInboxCallerAuthContext;
    threadId: string;
  }): Promise<void> {
    await this.sharingService.getCallerWritableThreadOrThrow({
      authContext,
      threadId,
    });
  }
}
