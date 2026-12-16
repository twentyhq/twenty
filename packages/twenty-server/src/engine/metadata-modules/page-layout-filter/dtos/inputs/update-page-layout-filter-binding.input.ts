import { Field, InputType } from '@nestjs/graphql';

import { IsOptional, IsString, IsUUID } from 'class-validator';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';

@InputType()
export class UpdatePageLayoutFilterBindingInput {
  // Saves identify the binding by its filter and widget before the server assigns its ID.
  @Field(() => UUIDScalarType)
  @IsUUID()
  pageLayoutWidgetId: string;

  @Field(() => UUIDScalarType)
  @IsUUID()
  fieldMetadataId: string;

  @Field(() => UUIDScalarType, { nullable: true })
  @IsOptional()
  @IsUUID()
  relationTargetFieldMetadataId?: string | null;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  subFieldName?: string | null;
}
