import { Field, ObjectType } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { ApplicationRecordsPermission } from 'src/engine/core-modules/application/application-grant-role/enums/application-records-permission.enum';

@ObjectType('ApplicationPendingObjectRecordsPermissions')
export class ApplicationPendingObjectRecordsPermissionsDTO {
  @Field(() => UUIDScalarType)
  objectMetadataId: string;

  @Field()
  objectUniversalIdentifier: string;

  @Field(() => [ApplicationRecordsPermission])
  recordsPermissions: ApplicationRecordsPermission[];
}
