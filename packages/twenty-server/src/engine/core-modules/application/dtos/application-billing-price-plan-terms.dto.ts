import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('ApplicationBillingPricePlanTerms')
export class ApplicationBillingPricePlanTermsDTO {
  // A string: a stored key can outlive the plan it named, which an enum would fail to serialize
  @Field()
  planKey: string;

  @Field(() => Int)
  amountCents: number;

  @Field(() => Int, { nullable: true })
  freeQuantity: number | null;
}
