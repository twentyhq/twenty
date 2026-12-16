import { ArgsType, Field } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { type InboxConversationInput } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-conversation.input';

const DEPRECATED_CONVERSATION_ARGUMENT = {
  nullable: true,
  deprecationReason: 'Use onInboxEvent for conversations instead.',
} as const;

// an application also follows a run it starts with ai.generate, by the runId it passes
@ArgsType()
export class InboxEventInput implements InboxConversationInput {
  @Field(() => UUIDScalarType, DEPRECATED_CONVERSATION_ARGUMENT)
  threadId?: string | null;

  @Field(() => UUIDScalarType, DEPRECATED_CONVERSATION_ARGUMENT)
  agentUniversalIdentifier?: string | null;

  @Field(() => String, DEPRECATED_CONVERSATION_ARGUMENT)
  threadKey?: string | null;

  @Field(() => UUIDScalarType, { nullable: true })
  runId?: string | null;
}
