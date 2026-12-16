import { ObjectType } from '@nestjs/graphql';

import { InboxChannelSummaryDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-channel-summary.dto';

@ObjectType('AgentChatChannelSummary')
export class LegacyInboxChannelSummaryDTO extends InboxChannelSummaryDTO {}
