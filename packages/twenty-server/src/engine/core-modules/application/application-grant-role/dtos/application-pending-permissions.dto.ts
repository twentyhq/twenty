import { Field, ObjectType } from '@nestjs/graphql';

import { ApplicationPendingObjectPermissionDTO } from 'src/engine/core-modules/application/application-grant-role/dtos/application-pending-object-permission.dto';

// Each true value is asked for by the requested role and waits for an approval
@ObjectType('ApplicationPendingPermissions')
export class ApplicationPendingPermissionsDTO {
  @Field()
  canReadAllObjectRecords: boolean;

  @Field()
  canCreateAllObjectRecords: boolean;

  @Field()
  canUpdateAllObjectRecords: boolean;

  @Field()
  canSoftDeleteAllObjectRecords: boolean;

  @Field()
  canDestroyAllObjectRecords: boolean;

  @Field()
  canUpdateAllSettings: boolean;

  @Field()
  canAccessAllTools: boolean;

  @Field()
  canAccessAllAgentChatChannels: boolean;

  @Field(() => [ApplicationPendingObjectPermissionDTO])
  objectPermissions: ApplicationPendingObjectPermissionDTO[];

  @Field(() => [String])
  permissionFlagUniversalIdentifiers: string[];
}
