import { Field, ObjectType } from '@nestjs/graphql';

import { ApplicationPendingRecordsPermissionsDTO } from 'src/engine/core-modules/application/application-grant-role/dtos/application-pending-records-permissions.dto';

// Each true value is asked for by the requested role and waits for an approval
@ObjectType('ApplicationPendingPermissions')
export class ApplicationPendingPermissionsDTO {
  @Field(() => ApplicationPendingRecordsPermissionsDTO)
  recordsPermissions: ApplicationPendingRecordsPermissionsDTO;

  @Field()
  canUpdateAllSettings: boolean;

  @Field()
  canAccessAllTools: boolean;

  @Field()
  canAccessAllAgentChatChannels: boolean;

  @Field(() => [String])
  permissionFlagUniversalIdentifiers: string[];
}
