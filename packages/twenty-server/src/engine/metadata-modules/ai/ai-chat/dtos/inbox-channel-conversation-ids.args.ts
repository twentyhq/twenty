import { ArgsType, Field, Int } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { InboxChannelAssignmentFilter } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-channel-assignment-filter.enum';
import { InboxChannelThreadFilter } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-channel-thread-filter.enum';
import { InboxChannelThreadStatus } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-channel-thread-status.enum';

@ArgsType()
export class InboxChannelConversationIdsArgs {
  @Field(() => UUIDScalarType)
  channelId: string;

  @Field(() => InboxChannelThreadStatus, { nullable: true })
  status: InboxChannelThreadStatus | null;

  @Field(() => InboxChannelAssignmentFilter, { nullable: true })
  assignment: InboxChannelAssignmentFilter | null;

  @Field(() => InboxChannelThreadFilter, { nullable: true })
  filter: InboxChannelThreadFilter | null;

  @Field(() => Int, { nullable: true })
  first: number | null;

  @Field(() => String, { nullable: true })
  after: string | null;
}
