import { Field, ObjectType } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { PublicApplicationRegistrationDTO } from 'src/engine/core-modules/application/application-registration/dtos/public-application-registration.dto';

@ObjectType('OAuthClientInstallRequest')
export class OAuthClientInstallRequestDTO {
  @Field(() => UUIDScalarType)
  id: string;

  @Field(() => UUIDScalarType)
  userId: string;

  @Field(() => PublicApplicationRegistrationDTO)
  applicationRegistration: PublicApplicationRegistrationDTO;

  @Field(() => [String])
  redirectUris: string[];
}
