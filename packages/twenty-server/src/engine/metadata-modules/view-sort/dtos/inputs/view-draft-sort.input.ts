import { Field, InputType, PickType } from '@nestjs/graphql';

import { IsEnum } from 'class-validator';
import { ViewSortDirection } from 'twenty-shared/types';

import { CreateViewSortInput } from 'src/engine/metadata-modules/view-sort/dtos/inputs/create-view-sort.input';

@InputType()
export class ViewDraftSortInput extends PickType(CreateViewSortInput, [
  'fieldMetadataId',
  'subFieldName',
  'relationTargetFieldMetadataId',
] as const) {
  @IsEnum(ViewSortDirection)
  @Field(() => ViewSortDirection, { nullable: false })
  direction: ViewSortDirection;
}
