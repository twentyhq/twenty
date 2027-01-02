import { Field, ObjectType, PickType } from '@nestjs/graphql';

import {
  RecordSharingGrantDTO,
  RecordSharingRoleDTO,
} from 'src/engine/permissions/record-share/dtos/record-sharing.dto';

@ObjectType('AgentChatChannelShare')
export class InboxChannelShareDTO extends PickType(RecordSharingGrantDTO, [
  'id',
  'principalType',
  'principalId',
  'rowCause',
]) {
  @Field(() => Boolean)
  hasAiAccess: boolean;
}

@ObjectType('AgentChatChannelSharingRole')
export class InboxChannelSharingRoleDTO extends PickType(RecordSharingRoleDTO, [
  'id',
  'label',
]) {}

@ObjectType('AgentChatChannelSharing')
export class InboxChannelSharingDTO {
  @Field(() => [InboxChannelSharingRoleDTO])
  roles: InboxChannelSharingRoleDTO[];

  @Field(() => [InboxChannelShareDTO])
  shares: InboxChannelShareDTO[];
}
