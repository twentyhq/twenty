import { FieldMetadataType } from '../FieldMetadataType';
import { type CompositeType } from '../composite-types/composite-type.interface';
import { type TagColor } from '../TagColor';

export const iconCompositeType: CompositeType = {
  type: FieldMetadataType.ICON,
  properties: [
    {
      name: 'name',
      type: FieldMetadataType.TEXT,
      hidden: false,
      isRequired: false,
    },
    {
      name: 'color',
      type: FieldMetadataType.TEXT,
      hidden: false,
      isRequired: false,
    },
    {
      name: 'backgroundColor',
      type: FieldMetadataType.TEXT,
      hidden: false,
      isRequired: false,
    },
  ],
};

export type IconMetadata = {
  name: string | null;
  color: TagColor | null;
  backgroundColor: TagColor | null;
};
