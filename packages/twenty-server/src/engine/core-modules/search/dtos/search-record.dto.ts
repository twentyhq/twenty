import { Field, ObjectType } from '@nestjs/graphql';

import { IsNotEmpty, IsNumber, IsString, IsUUID } from 'class-validator';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { RecordAvatarDTO } from 'src/engine/core-modules/record-crud/dtos/record-avatar.dto';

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
    deprecationReason: 'Use avatar.url instead.',
  })
  imageUrl: string;

  @Field(() => RecordAvatarDTO, { nullable: true })
  avatar?: RecordAvatarDTO | null;

  @Field(() => Number)
  @IsNumber()
  tsRankCD: number;

  @Field(() => Number)
  @IsNumber()
  tsRank: number;
}
