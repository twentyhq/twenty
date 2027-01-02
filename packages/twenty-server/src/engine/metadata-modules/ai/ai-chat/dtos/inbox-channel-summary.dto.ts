import { Field, Int, ObjectType } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { InboxTriageCountsDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-triage-counts.dto';

@ObjectType('AgentChatChannelSummary')
export class InboxChannelSummaryDTO extends InboxTriageCountsDTO {
  @Field(() => UUIDScalarType)
  channelId: string;

  @Field(() => Int)
  snoozedCount: number;

  @Field(() => Int)
  doneCount: number;
}
