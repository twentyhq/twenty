import { Field, ObjectType } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';

@ObjectType('ApplicationPendingObjectRecordsPermissions')
export class ApplicationPendingObjectRecordsPermissionsDTO {
  @Field(() => UUIDScalarType)
  objectMetadataId: string;

  @Field()
  objectUniversalIdentifier: string;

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
