import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType('OAuthClientObjectRecordsLimit')
export class OAuthClientObjectRecordsLimitDTO {
  @Field()
  objectUniversalIdentifier: string;

  @Field(() => Boolean, { nullable: true })
  canReadAllRecords?: boolean | null;

  @Field(() => Boolean, { nullable: true })
  canCreateAllRecords?: boolean | null;

  @Field(() => Boolean, { nullable: true })
  canUpdateAllRecords?: boolean | null;

  @Field(() => Boolean, { nullable: true })
  canSoftDeleteAllRecords?: boolean | null;

  @Field(() => Boolean, { nullable: true })
  canDestroyAllRecords?: boolean | null;
}
