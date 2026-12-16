import { ArgsType, Field, OmitType } from '@nestjs/graphql';

import { InboxChannelConversationIdsArgs } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-channel-conversation-ids.args';
import { type InboxChannelAssignmentFilter } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-channel-assignment-filter.enum';
import { type InboxChannelThreadFilter } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-channel-thread-filter.enum';
import { type InboxChannelThreadStatus } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-channel-thread-status.enum';
import { LEGACY_INBOX_CHANNEL_ASSIGNMENT_FILTER } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-channel-assignment-filter.enum';
import { LEGACY_INBOX_CHANNEL_THREAD_FILTER } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-channel-thread-filter.enum';
import { LEGACY_INBOX_CHANNEL_THREAD_STATUS } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-channel-thread-status.enum';

@ArgsType()
export class LegacyInboxChannelConversationIdsArgs extends OmitType(
  InboxChannelConversationIdsArgs,
  ['status', 'assignment', 'filter'],
) {
  @Field(() => LEGACY_INBOX_CHANNEL_THREAD_STATUS, { nullable: true })
  status: InboxChannelThreadStatus | null;

  @Field(() => LEGACY_INBOX_CHANNEL_ASSIGNMENT_FILTER, { nullable: true })
  assignment: InboxChannelAssignmentFilter | null;

  @Field(() => LEGACY_INBOX_CHANNEL_THREAD_FILTER, { nullable: true })
  filter: InboxChannelThreadFilter | null;
}
