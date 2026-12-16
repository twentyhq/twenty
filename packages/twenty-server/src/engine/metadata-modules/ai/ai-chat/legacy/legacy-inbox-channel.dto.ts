import { ObjectType } from '@nestjs/graphql';

import { InboxChannelDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-channel.dto';

@ObjectType('AgentChatChannel')
export class LegacyInboxChannelDTO extends InboxChannelDTO {}
