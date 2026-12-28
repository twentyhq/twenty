import { Field, InputType } from '@nestjs/graphql';

import { IsUUID } from 'class-validator';

@InputType()
export class DeleteApplicationRegistrationBillingPriceInput {
  @Field()
  @IsUUID()
  applicationRegistrationId: string;

  @Field()
  @IsUUID()
  universalIdentifier: string;
}
