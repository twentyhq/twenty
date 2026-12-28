import { Field, ObjectType } from '@nestjs/graphql';

import { IsOptional, IsString, IsUUID } from 'class-validator';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { RecordAvatarDTO } from 'src/engine/core-modules/record-crud/dtos/record-avatar.dto';

@ObjectType('RecordIdentifier')
export class RecordIdentifierDTO {
  @IsUUID()
  @Field(() => UUIDScalarType)
  id: string;

  @IsString()
  @Field(() => String)
  labelIdentifier: string;

  @IsOptional()
  @IsString()
  @Field(() => String, {
    nullable: true,
    deprecationReason: 'Use avatar.url instead.',
  })
  imageIdentifier?: string | null;

  @IsOptional()
  @Field(() => RecordAvatarDTO, { nullable: true })
  avatar?: RecordAvatarDTO | null;
}
