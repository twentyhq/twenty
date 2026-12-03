import { Field, InputType, Int } from '@nestjs/graphql';

import { IsDate, IsIn, IsOptional, IsUUID } from 'class-validator';
import { CAMPAIGN_SEND_SPREAD_DURATIONS_IN_MINUTES } from 'twenty-shared/constants';

@InputType()
export class SendMessageCampaignInput {
  @Field(() => String)
  @IsUUID('4')
  campaignId: string;

  @Field(() => Date, { nullable: true })
  @IsOptional()
  @IsDate()
  scheduledAt?: Date;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsIn(CAMPAIGN_SEND_SPREAD_DURATIONS_IN_MINUTES)
  spreadOverMinutes?: number;
}
