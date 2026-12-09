import { Field, Int, ObjectType } from '@nestjs/graphql';

import { type InboxAttentionLevel } from 'twenty-shared/ai';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { INBOX_ATTENTION_LEVEL } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-attention-level.enum';

@ObjectType('InboxDirectMessageAttention')
export class InboxDirectMessageAttentionDTO {
  @Field(() => UUIDScalarType)
  threadId: string;

  @Field(() => Int)
  count: number;

  @Field(() => INBOX_ATTENTION_LEVEL)
  level: InboxAttentionLevel;
}
