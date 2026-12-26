import { Field, ObjectType, registerEnumType } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { RunIdentityType } from 'src/engine/core-modules/run-identity/enums/run-identity-type.enum';

registerEnumType(RunIdentityType, { name: 'RunIdentityType' });

@ObjectType('RunIdentityDescription')
export class RunIdentityDescriptionDTO {
  @Field(() => RunIdentityType)
  type: RunIdentityType;

  @Field(() => UUIDScalarType, {
    nullable: true,
    description: 'Set when it is a member',
  })
  workspaceMemberId: string | null;

  @Field(() => String, {
    nullable: true,
    description: 'Null once it was deleted for good',
  })
  name: string | null;

  @Field(() => Boolean, {
    description:
      'False when nothing can run as it anymore, such as a member who left or a revoked API key',
  })
  isAvailable: boolean;
}
