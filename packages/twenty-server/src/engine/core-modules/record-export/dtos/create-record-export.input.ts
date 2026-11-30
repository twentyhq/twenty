import { Field, InputType } from '@nestjs/graphql';

import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsObject,
  IsOptional,
  IsTimeZone,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import GraphQLJSON from 'graphql-type-json';

import {
  type ObjectRecordFilter,
  type ObjectRecordOrderBy,
} from 'src/engine/api/graphql/workspace-query-builder/interfaces/object-record.interface';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { ViewDraftInput } from 'src/engine/metadata-modules/view/dtos/inputs/view-draft.input';

@InputType()
export class CreateRecordExportInput {
  @Field(() => UUIDScalarType)
  @IsUUID()
  objectMetadataId: string;

  // Shorthand for a view listing only these fields
  @Field(() => [UUIDScalarType], { nullable: true })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(500)
  @ArrayUnique()
  @IsUUID(undefined, { each: true })
  fieldMetadataIds?: string[];

  @Field(() => ViewDraftInput, { nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => ViewDraftInput)
  view?: ViewDraftInput;

  // Narrows the view, e.g. to selected records
  @Field(() => GraphQLJSON, { nullable: true })
  @IsOptional()
  @IsObject()
  filter?: ObjectRecordFilter;

  @Field(() => GraphQLJSON, { nullable: true })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  orderBy?: ObjectRecordOrderBy;

  // Resolves relative date filters of the view
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsTimeZone()
  timeZone?: string;
}
