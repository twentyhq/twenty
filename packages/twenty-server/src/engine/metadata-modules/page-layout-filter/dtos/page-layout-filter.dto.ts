import { Field, Float, HideField, ObjectType } from '@nestjs/graphql';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { type AuthoredOverrides } from 'src/engine/metadata-modules/overrides/types/authored-overrides.type';
import { PageLayoutFilterDefaultValueDTO } from 'src/engine/metadata-modules/page-layout-filter/dtos/page-layout-filter-default-value.dto';
import { type PageLayoutFilterOverrides } from 'src/engine/metadata-modules/page-layout-filter/entities/page-layout-filter.entity';

@ObjectType('PageLayoutFilter')
export class PageLayoutFilterDTO {
  @Field(() => UUIDScalarType)
  id: string;

  @Field(() => UUIDScalarType, { nullable: false })
  universalIdentifier: string;

  @Field(() => UUIDScalarType, { nullable: false })
  applicationId: string;

  @Field(() => UUIDScalarType, { nullable: false })
  pageLayoutId: string;

  @Field({ nullable: false })
  label: string;

  @Field(() => String, { nullable: true })
  icon?: string | null;

  @Field(() => Float, { nullable: false, defaultValue: 0 })
  position: number;

  @Field(() => UUIDScalarType, { nullable: false })
  fieldMetadataId: string;

  @Field(() => PageLayoutFilterDefaultValueDTO, { nullable: true })
  defaultValue?: PageLayoutFilterDefaultValueDTO | null;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;

  @Field(() => Boolean, { nullable: false })
  isActive: boolean;

  @Field(() => Date, { nullable: true })
  deletedAt?: Date | null;

  @HideField()
  overrides?: AuthoredOverrides<PageLayoutFilterOverrides> | null;
}
