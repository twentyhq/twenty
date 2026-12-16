import { ArgsType, Field } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { InboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-action.enum';

@ArgsType()
export class UpdateInboxConversationChannelStateArgs {
  @Field(() => [UUIDScalarType])
  threadIds: string[];

  @Field(() => InboxAction)
  action: InboxAction;

  @Field(() => Date, { nullable: true })
  snoozedUntil?: Date | null;
}
