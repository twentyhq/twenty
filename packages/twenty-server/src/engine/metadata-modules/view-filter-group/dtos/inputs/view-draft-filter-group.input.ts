import { Field, InputType, PickType } from '@nestjs/graphql';

import { IsUUID } from 'class-validator';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { CreateViewFilterGroupInput } from 'src/engine/metadata-modules/view-filter-group/dtos/inputs/create-view-filter-group.input';

@InputType()
export class ViewDraftFilterGroupInput extends PickType(
  CreateViewFilterGroupInput,
  ['parentViewFilterGroupId', 'logicalOperator'] as const,
) {
  // Filters and child groups reference their group by this id
  @IsUUID()
  @Field(() => UUIDScalarType, { nullable: false })
  id: string;
}
