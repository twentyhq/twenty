import { Field, InputType, PickType } from '@nestjs/graphql';

import { IsEnum } from 'class-validator';
import { ViewFilterOperand } from 'twenty-shared/types';

import { CreateViewFilterInput } from 'src/engine/metadata-modules/view-filter/dtos/inputs/create-view-filter.input';

@InputType()
export class ViewDraftFilterInput extends PickType(CreateViewFilterInput, [
  'id',
  'fieldMetadataId',
  'value',
  'viewFilterGroupId',
  'subFieldName',
  'relationTargetFieldMetadataId',
] as const) {
  @IsEnum(ViewFilterOperand)
  @Field({ nullable: false })
  operand: ViewFilterOperand;
}
