import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType({ isAbstract: true })
export class ApplicationPendingRecordsPermissionsValuesDTO {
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
}
