import { ArgsType, Field } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { InboxConversationInput } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-conversation.input';

// an application also follows a run it starts with ai.generate, by the runId it passes
@ArgsType()
export class InboxEventInput extends InboxConversationInput {
  @Field(() => UUIDScalarType, { nullable: true })
  runId?: string | null;
}
