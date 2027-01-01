import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('ApplicationPlanPriceInclusion')
export class ApplicationPlanPriceInclusionDTO {
  @Field()
  priceUniversalIdentifier: string;

  @Field(() => Boolean)
  isFullyIncluded: boolean;

  @Field(() => Int, { nullable: true })
  includedPerWorkspaceMember: number | null;

  @Field(() => Int, { nullable: true })
  includedPerWorkspace: number | null;
}
