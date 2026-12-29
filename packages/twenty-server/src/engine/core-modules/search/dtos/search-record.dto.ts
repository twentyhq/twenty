import { Field, ObjectType } from '@nestjs/graphql';

import { IsNotEmpty, IsNumber, IsString, IsUUID } from 'class-validator';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { RecordIconDTO } from 'src/engine/core-modules/record-crud/dtos/record-icon.dto';

@ObjectType('SearchRecord')
export class SearchRecordDTO {
  @Field(() => UUIDScalarType)
  @IsUUID()
  @IsNotEmpty()
  recordId: string;

  @Field(() => String)
  @IsString()
  @IsNotEmpty()
  objectNameSingular: string;

  @Field(() => String)
  @IsString()
  @IsNotEmpty()
  objectLabelSingular: string;

  @Field(() => String)
  @IsString()
  @IsNotEmpty()
  label: string;

  @Field(() => String, {
    nullable: true,
    deprecationReason: 'Use icon.url instead.',
  })
  imageUrl: string;

  @Field(() => RecordIconDTO, { nullable: true })
  icon?: RecordIconDTO | null;

  @Field(() => Number)
  @IsNumber()
  tsRankCD: number;

  @Field(() => Number)
  @IsNumber()
  tsRank: number;
}
