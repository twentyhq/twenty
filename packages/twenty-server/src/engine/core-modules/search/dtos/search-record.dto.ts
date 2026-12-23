import { Field, ObjectType } from '@nestjs/graphql';

import { IsNotEmpty, IsNumber, IsString, IsUUID } from 'class-validator';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { RecordAvatarGlyphDTO } from 'src/engine/core-modules/record-crud/dtos/record-avatar-glyph.dto';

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

  @Field(() => String, { nullable: true })
  imageUrl: string;

  @Field(() => RecordAvatarGlyphDTO, { nullable: true })
  avatarGlyph?: RecordAvatarGlyphDTO | null;

  @Field(() => Number)
  @IsNumber()
  tsRankCD: number;

  @Field(() => Number)
  @IsNumber()
  tsRank: number;
}
