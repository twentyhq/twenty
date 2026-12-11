import { Field, Float, ObjectType } from '@nestjs/graphql';
import { type PageLayoutFilterType as StoredPageLayoutFilterType } from 'twenty-shared/types';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { PageLayoutFilterBindingDTO } from 'src/engine/metadata-modules/page-layout-filter/dtos/page-layout-filter-binding.dto';
import { PageLayoutFilterDefaultValueDTO } from 'src/engine/metadata-modules/page-layout-filter/dtos/page-layout-filter-default-value.dto';
import { PageLayoutFilterType } from 'src/engine/metadata-modules/page-layout-filter/enums/page-layout-filter-type.enum';

@ObjectType('PageLayoutFilter')
export class PageLayoutFilterDTO {
  @Field(() => UUIDScalarType)
  id: string;

  @Field()
  label: string;

  @Field(() => Float)
  position: number;

  @Field(() => PageLayoutFilterType)
  type: StoredPageLayoutFilterType;

  @Field(() => String, { nullable: true })
  icon: string | null;

  @Field(() => UUIDScalarType, { nullable: true })
  fieldMetadataId: string | null;

  @Field(() => UUIDScalarType, { nullable: true })
  targetObjectMetadataId: string | null;

  @Field(() => PageLayoutFilterDefaultValueDTO, { nullable: true })
  defaultValue: PageLayoutFilterDefaultValueDTO | null;

  @Field(() => [PageLayoutFilterBindingDTO])
  bindings: PageLayoutFilterBindingDTO[];
}
