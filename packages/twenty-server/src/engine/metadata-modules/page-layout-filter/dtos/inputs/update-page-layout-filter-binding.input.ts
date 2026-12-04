import { Field, InputType } from '@nestjs/graphql';

import { IsUUID } from 'class-validator';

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
}
