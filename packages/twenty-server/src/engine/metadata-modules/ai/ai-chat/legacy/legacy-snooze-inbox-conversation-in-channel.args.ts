import { ArgsType, Field } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';

@ArgsType()
export class LegacySnoozeInboxConversationInChannelArgs {
  @Field(() => UUIDScalarType)
  threadId: string;

  @Field(() => Date)
  snoozedUntil: Date;
}
