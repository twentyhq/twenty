import { ObjectType } from '@nestjs/graphql';

import { InboxThreadDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-thread.dto';

@ObjectType('AgentChatThread')
export class LegacyInboxThreadDTO extends InboxThreadDTO {}
