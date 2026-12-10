import { Field, ObjectType } from '@nestjs/graphql';

import { InboxAttentionCountDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-attention-count.dto';
import { InboxChannelAttentionDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-channel-attention.dto';
import { InboxDirectMessageAttentionDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-direct-message-attention.dto';
import { InboxTriageCountsDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-triage-counts.dto';

@ObjectType('InboxAttention')
export class InboxAttentionDTO {
  @Field(() => InboxAttentionCountDTO)
  total: InboxAttentionCountDTO;

  @Field(() => InboxAttentionCountDTO)
  triage: InboxAttentionCountDTO;

  @Field(() => [InboxChannelAttentionDTO])
  channels: InboxChannelAttentionDTO[];

  @Field(() => [InboxDirectMessageAttentionDTO])
  directMessages: InboxDirectMessageAttentionDTO[];

  @Field(() => InboxTriageCountsDTO)
  triageCounts: InboxTriageCountsDTO;
}
