import { InputType, PickType } from '@nestjs/graphql';

import { CreateViewFieldInput } from 'src/engine/metadata-modules/view-field/dtos/inputs/create-view-field.input';

@InputType()
export class ViewDraftFieldInput extends PickType(CreateViewFieldInput, [
  'fieldMetadataId',
  'relationTargetFieldMetadataId',
  'label',
] as const) {}
