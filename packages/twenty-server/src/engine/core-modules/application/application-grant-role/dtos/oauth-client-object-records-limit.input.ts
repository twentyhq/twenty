import { InputType, OmitType } from '@nestjs/graphql';

import { OAuthClientObjectRecordsLimitDTO } from 'src/engine/core-modules/application/application-grant-role/dtos/oauth-client-object-records-limit.dto';

@InputType()
export class OAuthClientObjectRecordsLimitInput extends OmitType(
  OAuthClientObjectRecordsLimitDTO,
  [],
  InputType,
) {}
