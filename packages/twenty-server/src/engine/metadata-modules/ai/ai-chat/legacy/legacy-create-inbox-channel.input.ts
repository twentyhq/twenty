import { InputType } from '@nestjs/graphql';

import { CreateInboxChannelInput } from 'src/engine/metadata-modules/ai/ai-chat/dtos/create-inbox-channel.input';

@InputType('CreateAgentChatChannelInput')
export class LegacyCreateInboxChannelInput extends CreateInboxChannelInput {}
