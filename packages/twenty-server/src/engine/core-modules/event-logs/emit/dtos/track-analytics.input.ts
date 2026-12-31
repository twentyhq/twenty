import { ArgsType, Field } from '@nestjs/graphql';

import { IsNotEmpty, IsObject, IsOptional, IsString } from 'class-validator';
import GraphQLJSON from 'graphql-type-json';

import { type PageviewProperties } from 'src/engine/core-modules/event-logs/emit/events/pageview/pageview';

@ArgsType()
export class TrackAnalyticsInput {
  @Field(() => String)
  @IsNotEmpty()
  @IsString()
  name: string;

  @Field(() => GraphQLJSON, { nullable: true })
  @IsOptional()
  @IsObject()
  properties?: Partial<PageviewProperties>;
}
