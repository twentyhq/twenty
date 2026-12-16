import { ObjectType } from '@nestjs/graphql';

import { InboxMessagePartDTO } from 'src/engine/metadata-modules/ai/ai-agent-execution/dtos/inbox-message-part.dto';

@ObjectType('AgentMessagePart')
export class LegacyInboxMessagePartDTO extends InboxMessagePartDTO {}
