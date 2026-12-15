import { FieldMetadataType } from '../FieldMetadataType';
import { type CompositeType } from '../composite-types/composite-type.interface';

export const emailsCompositeType: CompositeType = {
  type: FieldMetadataType.EMAILS,
  properties: [
    {
      name: 'primaryEmail',
      type: FieldMetadataType.TEXT,
      hidden: false,
      isRequired: false,
      isIncludedInUniqueConstraint: true,
    },
    {
      name: 'primaryEmailCategory',
      type: FieldMetadataType.TEXT,
      hidden: false,
      isRequired: false,
    },
    {
      name: 'additionalEmails',
      type: FieldMetadataType.RAW_JSON,
      hidden: false,
      isRequired: false,
    },
    {
      name: 'additionalEmailCategories',
      type: FieldMetadataType.RAW_JSON,
      hidden: false,
      isRequired: false,
    },
  ],
};

export type EmailsMetadata = {
  primaryEmail: string;
  primaryEmailCategory?: string | null;
  additionalEmails: string[] | null;
  // Keyed by email so categories survive writes that only reorder or edit additionalEmails
  additionalEmailCategories?: Record<string, string> | null;
};
