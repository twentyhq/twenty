import { InputType } from '@nestjs/graphql';

import { UpdateInboxChannelInput } from 'src/engine/metadata-modules/ai/ai-chat/dtos/update-inbox-channel.input';

@InputType('UpdateAgentChatChannelInput')
export class LegacyUpdateInboxChannelInput extends UpdateInboxChannelInput {}
