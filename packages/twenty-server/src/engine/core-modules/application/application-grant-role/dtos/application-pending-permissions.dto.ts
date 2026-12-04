import { Field, ObjectType } from '@nestjs/graphql';

import { ApplicationPendingRecordsPermissionsDTO } from 'src/engine/core-modules/application/application-grant-role/dtos/application-pending-records-permissions.dto';
import { ApplicationSettingsPermission } from 'src/engine/core-modules/application/application-grant-role/enums/application-settings-permission.enum';

// What an approval adds to the application grant
@ObjectType('ApplicationPendingPermissions')
export class ApplicationPendingPermissionsDTO {
  @Field(() => ApplicationPendingRecordsPermissionsDTO)
  recordsPermissions: ApplicationPendingRecordsPermissionsDTO;

  @Field(() => [ApplicationSettingsPermission])
  settings: ApplicationSettingsPermission[];

  @Field(() => [String])
  permissionFlagUniversalIdentifiers: string[];
}
