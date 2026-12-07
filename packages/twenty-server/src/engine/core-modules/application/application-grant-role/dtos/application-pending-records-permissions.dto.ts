import { Field, ObjectType } from '@nestjs/graphql';

import { ApplicationPendingObjectRecordsPermissionsDTO } from 'src/engine/core-modules/application/application-grant-role/dtos/application-pending-object-records-permissions.dto';
import { ApplicationRecordsPermission } from 'src/engine/core-modules/application/application-grant-role/enums/application-records-permission.enum';

@ObjectType('ApplicationPendingRecordsPermissions')
export class ApplicationPendingRecordsPermissionsDTO {
  @Field(() => [ApplicationRecordsPermission])
  allRecords: ApplicationRecordsPermission[];

  @Field(() => [ApplicationPendingObjectRecordsPermissionsDTO])
  objects: ApplicationPendingObjectRecordsPermissionsDTO[];
}
