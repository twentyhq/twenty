import { ArgsType, Field, OmitType } from '@nestjs/graphql';

import { UpdateInboxConversationChannelStateArgs } from 'src/engine/metadata-modules/ai/ai-chat/dtos/update-inbox-conversation-channel-state.args';
import { type InboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-action.enum';
import { LEGACY_INBOX_ACTION } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-action.enum';

@ArgsType()
export class LegacyUpdateInboxConversationChannelStateArgs extends OmitType(
  UpdateInboxConversationChannelStateArgs,
  ['action'],
) {
  @Field(() => LEGACY_INBOX_ACTION)
  action: InboxAction;
}
