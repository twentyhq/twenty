import { Field, ObjectType } from '@nestjs/graphql';

import { ApplicationPendingRecordsPermissionsValuesDTO } from 'src/engine/core-modules/application/application-grant-role/dtos/application-pending-records-permissions-values.dto';
import { OAuthClientObjectRecordsLimitDTO } from 'src/engine/core-modules/application/application-grant-role/dtos/oauth-client-object-records-limit.dto';

@ObjectType('OAuthClientRecordsLimit')
export class OAuthClientRecordsLimitDTO extends ApplicationPendingRecordsPermissionsValuesDTO {
  @Field(() => [OAuthClientObjectRecordsLimitDTO])
  objects: OAuthClientObjectRecordsLimitDTO[];
}
