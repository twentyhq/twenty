import { Field, ObjectType } from '@nestjs/graphql';

import { IsDateString } from 'class-validator';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { InboxMessagePartDTO } from 'src/engine/metadata-modules/ai/ai-agent-execution/dtos/inbox-message-part.dto';
import { InboxMessageReactionSummaryDTO } from 'src/engine/metadata-modules/ai/ai-agent-execution/dtos/inbox-message-reaction-summary.dto';

@ObjectType('InboxConversationMessage')
export class InboxMessageDTO {
  @Field(() => UUIDScalarType)
  id: string;

  @Field(() => UUIDScalarType)
  threadId: string;

  @Field(() => UUIDScalarType, { nullable: true })
  turnId: string | null;

  @Field(() => UUIDScalarType, { nullable: true })
  agentId: string | null;

  @Field()
  isBuiltInAssistant: boolean;

  @Field(() => UUIDScalarType, { nullable: true })
  senderApplicationId: string | null;

  @Field(() => UUIDScalarType, { nullable: true })
  senderWorkspaceMemberId: string | null;

  @Field()
  role: 'system' | 'user' | 'assistant';

  @Field()
  status: 'queued' | 'sent';

  @Field(() => [InboxMessagePartDTO])
  parts: InboxMessagePartDTO[];

  @Field(() => [InboxMessageReactionSummaryDTO])
  reactions: InboxMessageReactionSummaryDTO[];

  @IsDateString()
  @Field(() => Date, { nullable: true })
  processedAt: Date | null;

  @IsDateString()
  @Field()
  createdAt: Date;
}
