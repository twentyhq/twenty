import { Field, ObjectType } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';

@ObjectType('PageLayoutFilterBinding')
export class PageLayoutFilterBindingDTO {
  @Field(() => UUIDScalarType)
  id: string;

  @Field(() => UUIDScalarType)
  pageLayoutWidgetId: string;

  @Field(() => UUIDScalarType)
  fieldMetadataId: string;

  @Field(() => UUIDScalarType, { nullable: true })
  relationTargetFieldMetadataId: string | null;

  @Field(() => String, { nullable: true })
  subFieldName: string | null;
}
