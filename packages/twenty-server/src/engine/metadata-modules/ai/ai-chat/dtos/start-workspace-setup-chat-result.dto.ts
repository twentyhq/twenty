import { Field, ObjectType } from '@nestjs/graphql';

import { LegacyInboxThreadDTO } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-thread.dto';
import { InboxThreadDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-thread.dto';
import { WorkspaceSetupChatOutcome } from 'src/engine/metadata-modules/ai/ai-chat/enums/workspace-setup-chat-outcome.enum';

@ObjectType('StartWorkspaceSetupChatResult')
export class StartWorkspaceSetupChatResultDTO {
  @Field(() => WorkspaceSetupChatOutcome)
  outcome: WorkspaceSetupChatOutcome;

  @Field(() => InboxThreadDTO, { nullable: true })
  inboxConversation: InboxThreadDTO | null;

  @Field(() => LegacyInboxThreadDTO, {
    nullable: true,
    deprecationReason: 'Use inboxConversation instead.',
  })
  thread: LegacyInboxThreadDTO | null;
}
