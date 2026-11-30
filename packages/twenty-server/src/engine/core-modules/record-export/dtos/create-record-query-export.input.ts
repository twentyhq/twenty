import { Field, InputType } from '@nestjs/graphql';

import { IsObject, IsOptional, IsString, MaxLength } from 'class-validator';
import GraphQLJSON from 'graphql-type-json';

@InputType()
export class CreateRecordQueryExportInput {
  // A findMany query of the workspace GraphQL API; the columns are the fields it selects
  @Field(() => String)
  @IsString()
  @MaxLength(100_000)
  query: string;

  @Field(() => GraphQLJSON, { nullable: true })
  @IsOptional()
  @IsObject()
  variables?: Record<string, unknown>;
}
