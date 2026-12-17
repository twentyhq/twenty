import { Field, ObjectType } from '@nestjs/graphql';

import { ChannelVisibilityBypassingRolesDTO } from 'src/engine/permissions/internal/channel-visibility/dtos/channel-visibility-bypassing-roles.dto';

@ObjectType('RolesBypassingChannelVisibility')
export class RolesBypassingChannelVisibilityDTO {
  @Field(() => ChannelVisibilityBypassingRolesDTO)
  messages: ChannelVisibilityBypassingRolesDTO;

  @Field(() => ChannelVisibilityBypassingRolesDTO)
  calendarEvents: ChannelVisibilityBypassingRolesDTO;
}
