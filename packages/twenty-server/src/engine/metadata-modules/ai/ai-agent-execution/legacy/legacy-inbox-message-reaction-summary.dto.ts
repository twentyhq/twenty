import { ObjectType } from '@nestjs/graphql';

import { InboxMessageReactionSummaryDTO } from 'src/engine/metadata-modules/ai/ai-agent-execution/dtos/inbox-message-reaction-summary.dto';

@ObjectType('AgentMessageReactionSummary')
export class LegacyInboxMessageReactionSummaryDTO extends InboxMessageReactionSummaryDTO {}
