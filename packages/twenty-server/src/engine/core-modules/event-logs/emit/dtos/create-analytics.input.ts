import { ArgsType, Field, registerEnumType } from '@nestjs/graphql';

import { IsEnum, IsObject, IsOptional, IsString } from 'class-validator';
import GraphQLJSON from 'graphql-type-json';

import { type PageviewProperties } from 'src/engine/core-modules/event-logs/emit/events/pageview/pageview';

enum AnalyticsType {
  PAGEVIEW = 'pageview',
  TRACK = 'track',
}

registerEnumType(AnalyticsType, {
  name: 'AnalyticsType',
});

@ArgsType()
export class CreateAnalyticsInputV2 {
  @Field(() => AnalyticsType)
  @IsEnum(AnalyticsType)
  type: 'pageview' | 'track';

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  name?: string;

  // Ignored: only the server emits events. Kept so that a page view sent by an older frontend stays valid
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  event?: string;

  @Field(() => GraphQLJSON, { nullable: true })
  @IsOptional()
  @IsObject()
  properties?: Partial<PageviewProperties>;
}
