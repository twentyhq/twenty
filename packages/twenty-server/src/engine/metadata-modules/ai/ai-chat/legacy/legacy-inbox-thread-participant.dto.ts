import { ObjectType } from '@nestjs/graphql';

import { InboxThreadParticipantDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-thread-participant.dto';

@ObjectType('AgentChatThreadParticipant')
export class LegacyInboxThreadParticipantDTO extends InboxThreadParticipantDTO {}
