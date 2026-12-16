import { ObjectType } from '@nestjs/graphql';

import { InboxChannelThreadIdsDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-channel-thread-ids.dto';

@ObjectType('AgentChatChannelThreadIds')
export class LegacyInboxChannelThreadIdsDTO extends InboxChannelThreadIdsDTO {}
