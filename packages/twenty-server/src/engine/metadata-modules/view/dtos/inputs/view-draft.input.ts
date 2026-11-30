import { Field, InputType, PickType } from '@nestjs/graphql';

import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsOptional,
  ValidateNested,
} from 'class-validator';

import { CreateViewInput } from 'src/engine/metadata-modules/view/dtos/inputs/create-view.input';
import { ViewDraftFieldInput } from 'src/engine/metadata-modules/view-field/dtos/inputs/view-draft-field.input';
import { ViewDraftFilterGroupInput } from 'src/engine/metadata-modules/view-filter-group/dtos/inputs/view-draft-filter-group.input';
import { ViewDraftFilterInput } from 'src/engine/metadata-modules/view-filter/dtos/inputs/view-draft-filter.input';
import { ViewDraftSortInput } from 'src/engine/metadata-modules/view-sort/dtos/inputs/view-draft-sort.input';

// A view as the client currently shows it, saved or not, in the shapes a saved view is stored in
@InputType()
export class ViewDraftInput extends PickType(CreateViewInput, [
  'anyFieldFilterValue',
  'presetFilter',
] as const) {
  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => ViewDraftFieldInput)
  @Field(() => [ViewDraftFieldInput])
  viewFields: ViewDraftFieldInput[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => ViewDraftFilterInput)
  @Field(() => [ViewDraftFilterInput], { nullable: true })
  viewFilters?: ViewDraftFilterInput[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => ViewDraftFilterGroupInput)
  @Field(() => [ViewDraftFilterGroupInput], { nullable: true })
  viewFilterGroups?: ViewDraftFilterGroupInput[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => ViewDraftSortInput)
  @Field(() => [ViewDraftSortInput], { nullable: true })
  viewSorts?: ViewDraftSortInput[];
}
