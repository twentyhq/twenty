import { ObjectType } from '@nestjs/graphql';

import { InboxEventDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-event.dto';

@ObjectType('AgentChatEvent')
export class LegacyInboxEventDTO extends InboxEventDTO {}
