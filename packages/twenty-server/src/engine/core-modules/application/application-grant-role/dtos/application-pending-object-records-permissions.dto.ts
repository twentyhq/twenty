import { Field, ObjectType } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { ApplicationPendingRecordsPermissionsValuesDTO } from 'src/engine/core-modules/application/application-grant-role/dtos/application-pending-records-permissions-values.dto';

@ObjectType('ApplicationPendingObjectRecordsPermissions')
export class ApplicationPendingObjectRecordsPermissionsDTO extends ApplicationPendingRecordsPermissionsValuesDTO {
  @Field(() => UUIDScalarType)
  objectMetadataId: string;

  @Field()
  objectUniversalIdentifier: string;
}
