import { FieldMetadataType } from '../FieldMetadataType';
import { type CompositeType } from '../composite-types/composite-type.interface';
import { type TagColor } from '../TagColor';

export const avatarCompositeType: CompositeType = {
  type: FieldMetadataType.AVATAR,
  properties: [
    {
      name: 'iconName',
      type: FieldMetadataType.TEXT,
      hidden: false,
      isRequired: false,
    },
    {
      name: 'iconColor',
      type: FieldMetadataType.TEXT,
      hidden: false,
      isRequired: false,
    },
    {
      name: 'emoji',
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
    {
      name: 'files',
      type: FieldMetadataType.FILES,
      hidden: false,
      isRequired: false,
    },
  ],
};

export type AvatarFile = {
  fileId: string;
  label: string;
  extension?: string;
  url?: string;
};

export type AvatarMetadata = {
  iconName: string | null;
  iconColor: TagColor | null;
  emoji: string | null;
  backgroundColor: TagColor | null;
  files: AvatarFile[] | null;
};
