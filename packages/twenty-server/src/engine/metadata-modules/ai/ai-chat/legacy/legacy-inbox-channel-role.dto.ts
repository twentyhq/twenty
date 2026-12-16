import { ObjectType } from '@nestjs/graphql';

import { InboxChannelRoleDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-channel-role.dto';

@ObjectType('AgentChatChannelRole')
export class LegacyInboxChannelRoleDTO extends InboxChannelRoleDTO {}
