import { type CompositeProperty, FieldMetadataType } from 'twenty-shared/types';

// Their columns exist one release before the composite type declares them. See docs/UPGRADE_COMMANDS.md.
export const PROVISIONED_COMPOSITE_PROPERTIES: Partial<
  Record<FieldMetadataType, CompositeProperty[]>
> = {
  [FieldMetadataType.PHONES]: [
    {
      name: 'primaryPhoneCategory',
      type: FieldMetadataType.TEXT,
      hidden: false,
      isRequired: false,
    },
  ],
  [FieldMetadataType.EMAILS]: [
    {
      name: 'categories',
      type: FieldMetadataType.RAW_JSON,
      hidden: false,
      isRequired: false,
    },
  ],
};
