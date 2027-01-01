import { Field, ObjectType } from '@nestjs/graphql';

import { ApplicationPendingApplicationPermissionDTO } from 'src/engine/core-modules/application/application-grant-role/dtos/application-pending-application-permission.dto';
import { ApplicationPendingRecordsPermissionsDTO } from 'src/engine/core-modules/application/application-grant-role/dtos/application-pending-records-permissions.dto';
import { LEGACY_INBOX_CHANNEL_ACCESS_DEPRECATION_REASON } from 'src/engine/metadata-modules/role/constants/legacy-inbox-channel-access-deprecation-reason.constant';

@ObjectType('ApplicationPendingPermissions')
export class ApplicationPendingPermissionsDTO {
  @Field(() => ApplicationPendingRecordsPermissionsDTO)
  recordsPermissions: ApplicationPendingRecordsPermissionsDTO;

  @Field()
  canUpdateAllSettings: boolean;

  @Field()
  canAccessAllTools: boolean;

  @Field()
  canAccessAllInboxChannels: boolean;

  @Field({ deprecationReason: LEGACY_INBOX_CHANNEL_ACCESS_DEPRECATION_REASON })
  canAccessAllAgentChatChannels: boolean;

  @Field()
  canAccessAllApplications: boolean;

  @Field(() => [ApplicationPendingApplicationPermissionDTO])
  applicationPermissions: ApplicationPendingApplicationPermissionDTO[];

  @Field(() => [String])
  permissionFlagUniversalIdentifiers: string[];
}
