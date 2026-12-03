import { Field, ObjectType } from '@nestjs/graphql';

import { ApplicationPendingObjectRecordsPermissionsDTO } from 'src/engine/core-modules/application/application-grant-role/dtos/application-pending-object-records-permissions.dto';

@ObjectType('ApplicationPendingRecordsPermissions')
export class ApplicationPendingRecordsPermissionsDTO {
  @Field()
  canReadAllRecords: boolean;

  @Field()
  canCreateAllRecords: boolean;

  @Field()
  canUpdateAllRecords: boolean;

  @Field()
  canSoftDeleteAllRecords: boolean;

  @Field()
  canDestroyAllRecords: boolean;

  @Field(() => [ApplicationPendingObjectRecordsPermissionsDTO])
  objects: ApplicationPendingObjectRecordsPermissionsDTO[];
}
