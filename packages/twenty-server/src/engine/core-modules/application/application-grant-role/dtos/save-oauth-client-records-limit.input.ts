import { Field, InputType } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { OAuthClientObjectRecordsLimitInput } from 'src/engine/core-modules/application/application-grant-role/dtos/oauth-client-object-records-limit.input';

@InputType()
export class SaveOAuthClientRecordsLimitInput {
  @Field(() => UUIDScalarType)
  applicationId: string;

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

  @Field(() => [OAuthClientObjectRecordsLimitInput])
  objects: OAuthClientObjectRecordsLimitInput[];
}
