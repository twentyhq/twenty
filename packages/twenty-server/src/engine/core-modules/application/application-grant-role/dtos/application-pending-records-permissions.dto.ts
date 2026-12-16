import { Field, ObjectType } from '@nestjs/graphql';

import { ApplicationPendingObjectRecordsPermissionsDTO } from 'src/engine/core-modules/application/application-grant-role/dtos/application-pending-object-records-permissions.dto';
import { ApplicationPendingRecordsPermissionsValuesDTO } from 'src/engine/core-modules/application/application-grant-role/dtos/application-pending-records-permissions-values.dto';

@ObjectType('ApplicationPendingRecordsPermissions')
export class ApplicationPendingRecordsPermissionsDTO extends ApplicationPendingRecordsPermissionsValuesDTO {
  @Field(() => [ApplicationPendingObjectRecordsPermissionsDTO])
  objects: ApplicationPendingObjectRecordsPermissionsDTO[];
}
