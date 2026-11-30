import { Field, ObjectType } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { ApplicationHealthCheckResultDTO } from 'src/engine/core-modules/application/dtos/application-health-check-result.dto';

@ObjectType('ConnectionCheckResult')
export class ConnectionCheckResultDTO {
  @Field(() => UUIDScalarType)
  connectedAccountId: string;

  @Field(() => ApplicationHealthCheckResultDTO)
  result: ApplicationHealthCheckResultDTO;
}
