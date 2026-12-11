import { Field, Int, ObjectType } from '@nestjs/graphql';

import { type InboxAttentionLevel } from 'twenty-shared/ai';

import { INBOX_ATTENTION_LEVEL } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-attention-level.enum';

@ObjectType('InboxAttentionCount')
export class InboxAttentionCountDTO {
  @Field(() => Int)
  count: number;

  @Field(() => INBOX_ATTENTION_LEVEL)
  level: InboxAttentionLevel;
}
