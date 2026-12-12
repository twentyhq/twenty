import { Field, InputType } from '@nestjs/graphql';

import { Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  ValidateNested,
} from 'class-validator';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { PageFilterValueInput } from 'src/modules/dashboard/chart-data/dtos/inputs/page-filter-value.input';

@InputType({ isAbstract: true })
export class ChartDataInput {
  @Field(() => UUIDScalarType)
  @IsUUID()
  @IsNotEmpty()
  objectMetadataId: string;

  @Field(() => UUIDScalarType, { nullable: true })
  @IsUUID()
  @IsOptional()
  widgetId?: string | null;

  @Field(() => [PageFilterValueInput], { nullable: true })
  @IsOptional()
  @IsArray()
  @ArrayUnique((value: PageFilterValueInput) =>
    value.pageLayoutFilterId.toLowerCase(),
  )
  @ValidateNested({ each: true })
  @Type(() => PageFilterValueInput)
  pageFilterValues?: PageFilterValueInput[] | null;
}
