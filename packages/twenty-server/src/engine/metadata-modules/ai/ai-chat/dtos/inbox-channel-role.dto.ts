import { Field, ObjectType } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { LEGACY_INBOX_CHANNEL_ACCESS_DEPRECATION_REASON } from 'src/engine/metadata-modules/role/constants/legacy-inbox-channel-access-deprecation-reason.constant';

@ObjectType('AgentChatChannelRole')
export class InboxChannelRoleDTO {
  @Field(() => UUIDScalarType)
  id: string;

  @Field(() => String)
  label: string;

  @Field(() => String, { nullable: true })
  icon: string | null;

  @Field(() => Boolean)
  canAccessAllInboxChannels: boolean;

  @Field(() => Boolean, {
    deprecationReason: LEGACY_INBOX_CHANNEL_ACCESS_DEPRECATION_REASON,
  })
  canAccessAllAgentChatChannels: boolean;
}
