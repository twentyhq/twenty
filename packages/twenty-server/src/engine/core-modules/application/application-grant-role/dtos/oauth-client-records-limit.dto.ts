import { ObjectType } from '@nestjs/graphql';

import { ApplicationPendingRecordsPermissionsValuesDTO } from 'src/engine/core-modules/application/application-grant-role/dtos/application-pending-records-permissions-values.dto';

@ObjectType('OAuthClientRecordsLimit')
export class OAuthClientRecordsLimitDTO extends ApplicationPendingRecordsPermissionsValuesDTO {}
