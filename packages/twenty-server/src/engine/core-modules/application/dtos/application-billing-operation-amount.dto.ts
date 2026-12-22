import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('ApplicationBillingOperationAmount')
export class ApplicationBillingOperationAmountDTO {
  @Field()
  operation: string;

  @Field()
  label: string;

  // Null until the developer sets an amount: the application then sends its own
  @Field(() => Int, { nullable: true })
  creditsPerUnitMicro: number | null;

  // Set ahead for an operation no published version declares yet
  @Field()
  isPending: boolean;
}
