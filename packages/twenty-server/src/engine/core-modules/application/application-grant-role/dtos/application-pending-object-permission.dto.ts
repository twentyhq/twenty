import { Field, ObjectType } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';

@ObjectType('ApplicationPendingObjectPermission')
export class ApplicationPendingObjectPermissionDTO {
  @Field(() => UUIDScalarType)
  objectMetadataId: string;

  @Field()
  objectUniversalIdentifier: string;

  @Field()
  canReadObjectRecords: boolean;

  @Field()
  canCreateObjectRecords: boolean;

  @Field()
  canUpdateObjectRecords: boolean;

  @Field()
  canSoftDeleteObjectRecords: boolean;

  @Field()
  canDestroyObjectRecords: boolean;
}
