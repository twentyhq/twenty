import { Field, ObjectType, OmitType } from '@nestjs/graphql';

import { InboxMessageDTO } from 'src/engine/metadata-modules/ai/ai-agent-execution/dtos/inbox-message.dto';
import { LegacyInboxMessagePartDTO } from 'src/engine/metadata-modules/ai/ai-agent-execution/legacy/legacy-inbox-message-part.dto';
import { LegacyInboxMessageReactionSummaryDTO } from 'src/engine/metadata-modules/ai/ai-agent-execution/legacy/legacy-inbox-message-reaction-summary.dto';

@ObjectType('AgentMessage')
export class LegacyInboxMessageDTO extends OmitType(InboxMessageDTO, [
  'parts',
  'reactions',
]) {
  @Field(() => [LegacyInboxMessagePartDTO])
  parts: LegacyInboxMessagePartDTO[];

  @Field(() => [LegacyInboxMessageReactionSummaryDTO])
  reactions: LegacyInboxMessageReactionSummaryDTO[];
}
