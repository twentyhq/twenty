import { InputType } from '@nestjs/graphql';

import { AddInboxThreadParticipantsInputDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/add-inbox-thread-participants.input';

@InputType('AddAgentChatThreadParticipantsInput')
export class LegacyAddInboxThreadParticipantsInputDTO extends AddInboxThreadParticipantsInputDTO {}
