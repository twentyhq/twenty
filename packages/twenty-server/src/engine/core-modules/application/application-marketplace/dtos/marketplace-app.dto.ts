import { Field, ObjectType } from '@nestjs/graphql';

import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

@ObjectType('MarketplaceApp')
export class MarketplaceAppDTO {
  @IsString()
  @IsNotEmpty()
  @Field()
  id: string;

  @IsString()
  @IsNotEmpty()
  @Field()
  name: string;

  @IsString()
  @Field()
  @MaxLength(160)
  description: string;

  @IsString()
  @Field()
  author: string;

  @IsString()
  @Field({ deprecationReason: 'Use categories instead' })
  category: string;

  @IsString({ each: true })
  @Field(() => [String])
  categories: string[];

  @IsOptional()
  @IsString()
  @Field({ nullable: true })
  logoUrl?: string;

  @IsOptional()
  @IsString()
  @Field({ nullable: true })
  sourcePackage?: string;

  @IsOptional()
  @IsString()
  @Field({ nullable: true })
  connectUrl?: string;

  @IsBoolean()
  @Field(() => Boolean)
  isListed: boolean;

  @IsBoolean()
  @Field(() => Boolean)
  hasMcpServers: boolean;
}
