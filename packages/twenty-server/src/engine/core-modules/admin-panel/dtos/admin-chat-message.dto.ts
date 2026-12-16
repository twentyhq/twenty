import { Field, ObjectType } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { AdminChatMessagePartDTO } from 'src/engine/core-modules/admin-panel/dtos/admin-chat-message-part.dto';
import { InboxMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-role.enum';

import { LEGACY_INBOX_MESSAGE_ROLE } from 'src/engine/core-modules/admin-panel/enums/inbox-message-role.enum';

@ObjectType('AdminChatMessage')
export class AdminChatMessageDTO {
  @Field(() => UUIDScalarType)
  id: string;

  @Field(() => InboxMessageRole)
  inboxRole: InboxMessageRole;

  @Field(() => LEGACY_INBOX_MESSAGE_ROLE, {
    deprecationReason: 'Use inboxRole instead.',
  })
  role: InboxMessageRole;

  @Field(() => [AdminChatMessagePartDTO])
  parts: AdminChatMessagePartDTO[];

  @Field(() => Date)
  createdAt: Date;
}
