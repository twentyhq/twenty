import { type FieldMetadataItemRelation } from '@/object-metadata/types/FieldMetadataItemRelation';
import { type ZodHelperLiteral } from '@/object-record/record-field/ui/types/ZodHelperLiteral';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { type CurrencyCode } from 'twenty-shared/constants';
import {
  ConnectedAccountProvider,
  type AllowedAddressSubField,
  type AvatarMetadata,
  type FieldMetadataCategoriesSettings,
  type FieldMetadataMultiItemSettings,
  type FileCategory,
  type IconMetadata,
} from 'twenty-shared/types';
import { type ThemeColor } from 'twenty-ui/theme';
import { z } from 'zod';
import { type RelationType } from '~/generated-metadata/graphql';
import { doNotTranslate } from 'twenty-shared/i18n';

type BaseFieldMetadata = {
  description?: string | null;
  fieldName: string;
  objectMetadataNameSingular?: string;
  applicationId?: string | null;
  isUIEditable?: boolean;
};

export type FieldUuidMetadata = BaseFieldMetadata & {
  settings?: null;
};

export type FieldBooleanMetadata = BaseFieldMetadata & {
  settings?: null;
};

export type FieldTextMetadata = BaseFieldMetadata & {
  placeHolder: string;
  settings?: {
    displayedMaxRows?: number;
  };
};

export enum FieldDateDisplayFormat {
  RELATIVE = 'RELATIVE',
  USER_SETTINGS = 'USER_SETTINGS',
  CUSTOM = 'CUSTOM',
}

export type FieldDateMetadataSettings =
  | {
      displayFormat?: FieldDateDisplayFormat.CUSTOM;
      customUnicodeDateFormat: string;
    }
  | {
      displayFormat?: Exclude<
        FieldDateDisplayFormat,
        FieldDateDisplayFormat.CUSTOM
      >;
    };

export type FieldDateTimeMetadata = BaseFieldMetadata & {
  placeHolder: string;
  settings?: FieldDateMetadataSettings;
};

export type FieldDateMetadata = BaseFieldMetadata & {
  placeHolder: string;
  settings?: FieldDateMetadataSettings;
};

export const FIELD_NUMBER_VARIANT = [
  'number',
  'percentage',
  'shortNumber',
] as const;
export type FieldNumberVariant = (typeof FIELD_NUMBER_VARIANT)[number];

export type FieldNumberMetadata = BaseFieldMetadata & {
  placeHolder: string;
  isPositive?: boolean;
  settings?: {
    decimals?: number;
    type?: FieldNumberVariant;
  };
};

export type FieldLinkMetadata = BaseFieldMetadata & {
  placeHolder: string;
  settings?: null;
};

export type FieldLinksMetadata = BaseFieldMetadata & {
  settings?: FieldMetadataMultiItemSettings | null;
};

export type FieldCurrencyMetadata = BaseFieldMetadata & {
  placeHolder: string;
  isPositive?: boolean;
  settings?: {
    format: FieldCurrencyFormat | null;
    decimals?: number;
  };
};

export type FieldFullNameMetadata = BaseFieldMetadata & {
  placeHolder: string;
  settings?: null;
};

export type FieldIconMetadata = BaseFieldMetadata & {
  settings?: null;
};

export type FieldAvatarMetadata = BaseFieldMetadata & {
  settings?: FieldMetadataMultiItemSettings | null;
};

export type FieldEmailMetadata = BaseFieldMetadata & {
  placeHolder: string;
  settings?: null;
};

export type FieldCategoriesMetadataSettings = FieldMetadataMultiItemSettings &
  FieldMetadataCategoriesSettings;

export type FieldEmailsMetadata = BaseFieldMetadata & {
  settings?: FieldCategoriesMetadataSettings | null;
};

export type FieldPhoneMetadata = BaseFieldMetadata & {
  placeHolder: string;
  settings?: null;
};

export type FieldRatingMetadata = BaseFieldMetadata & {
  settings?: null;
};

export type FieldAddressMetadata = BaseFieldMetadata & {
  placeHolder: string;
  settings?: {
    subFields?: AllowedAddressSubField[] | null;
  };
};

export type FieldRawJsonMetadata = BaseFieldMetadata & {
  placeHolder: string;
  settings?: null;
};

export type FieldRichTextMetadata = BaseFieldMetadata & {
  settings?: null;
};

export type FieldPositionMetadata = BaseFieldMetadata & {
  settings?: null;
};

export type FieldRelationMetadataSettings = {
  relationType?: RelationType;
  // Join column name for the foreign key (e.g., "petId" for a "pet" relation)
  joinColumnName?: string | null;
  // Points to the target field on the junction object
  // For MORPH_RELATION fields, morphRelations already contains all targets
  junctionTargetFieldId?: string;
} | null;

// for later: refactor this in order to directly use relation without mapping
export type FieldRelationMetadata = BaseFieldMetadata & {
  relationFieldMetadataId: string;
  relationObjectMetadataNamePlural: string;
  relationObjectMetadataNameSingular: string;
  relationObjectMetadataId: string;
  relationType?: RelationType;
  targetFieldMetadataName?: string;
  useEditButton?: boolean;
  settings?: FieldRelationMetadataSettings;
};

export type FieldMorphRelationMetadata = BaseFieldMetadata & {
  morphRelations: FieldMetadataItemRelation[];
  relationType: RelationType;
  useEditButton?: boolean;
  settings?: FieldRelationMetadataSettings;
};

type FieldSelectMetadataOption = {
  label: string;
  color: ThemeColor;
  value: string;
  description?: string | null;
  isActive?: boolean;
};

export type FieldSelectMetadata = BaseFieldMetadata & {
  options: FieldSelectMetadataOption[];
  isNullable: boolean;
  settings?: null;
};

export type FieldMultiSelectMetadata = BaseFieldMetadata & {
  options: FieldSelectMetadataOption[];
  settings?: null;
};

export type FieldActorMetadata = BaseFieldMetadata & {
  settings?: null;
};

export type FieldArrayMetadata = BaseFieldMetadata & {
  values: { label: string; value: string }[];
  settings?: FieldMetadataMultiItemSettings | null;
};

export type FieldPhonesMetadata = BaseFieldMetadata & {
  settings?: FieldCategoriesMetadataSettings | null;
};

export type FieldTsVectorMetadata = BaseFieldMetadata & {
  settings?: null;
};

export type FieldFilesMetadata = BaseFieldMetadata & {
  settings?: FieldMetadataMultiItemSettings | null;
};

export type FieldMetadata =
  | FieldAvatarMetadata
  | FieldBooleanMetadata
  | FieldCurrencyMetadata
  | FieldDateTimeMetadata
  | FieldDateMetadata
  | FieldEmailMetadata
  | FieldEmailsMetadata
  | FieldFilesMetadata
  | FieldFullNameMetadata
  | FieldIconMetadata
  | FieldLinkMetadata
  | FieldLinksMetadata
  | FieldNumberMetadata
  | FieldPhoneMetadata
  | FieldPhonesMetadata
  | FieldRatingMetadata
  | FieldRelationMetadata
  | FieldMorphRelationMetadata
  | FieldSelectMetadata
  | FieldMultiSelectMetadata
  | FieldTextMetadata
  | FieldUuidMetadata
  | FieldAddressMetadata
  | FieldActorMetadata
  | FieldArrayMetadata
  | FieldTsVectorMetadata
  | FieldRawJsonMetadata
  | FieldRichTextMetadata;

export type FieldTextValue = string;
export type FieldUUidValue = string; // TODO: can we replace with a template literal type, or maybe overkill ?
export type FieldDateTimeValue = string | null;
export type FieldDateValue = string | null;
export type FieldNumberValue = number | null;
export type FieldBooleanValue = boolean;

export type FieldEmailsValue = {
  primaryEmail: string;
  additionalEmails: string[] | null;
  categories?: Record<string, string> | null;
};
export type FieldLinksValue = {
  primaryLinkLabel: string | null;
  primaryLinkUrl: string | null;
  secondaryLinks?: { label: string | null; url: string | null }[] | null;
};
export type FormFieldLinksValue = {
  primaryLinkLabel: string | null;
  primaryLinkUrl: string | null;
  secondaryLinks?:
    | { label: string | null; url: string | null }[]
    | string
    | null;
};

export const fieldMetadataCurrencyFormat = ['short', 'full'] as const;
export type FieldCurrencyFormat = (typeof fieldMetadataCurrencyFormat)[number];
export type FieldCurrencyValue = {
  currencyCode: CurrencyCode;
  amountMicros: number | null;
};
export type FormFieldCurrencyValue = {
  currencyCode: CurrencyCode | null;
  amountMicros: number | string | null;
};
export type FieldFullNameValue = { firstName: string; lastName: string };
export type FieldIconValue = IconMetadata;
export type FieldAvatarValue = AvatarMetadata;
export type FieldAddressValue = {
  addressStreet1: string | null;
  addressStreet2: string | null;
  addressCity: string | null;
  addressState: string | null;
  addressPostcode: string | null;
  addressCountry: string | null;
  addressLat: number | null;
  addressLng: number | null;
};
export type FieldSelectValue = string | null;
export type FieldMultiSelectValue = string[] | null;

export type FieldRelationToOneValue = ObjectRecord | null;

export type FieldRelationFromManyValue = ObjectRecord[];

export type FieldRelationValue<
  T extends FieldRelationToOneValue | FieldRelationFromManyValue,
> = T;

export type FieldMorphRelationManyToOneValue = {
  objectNameSingular: string;
  objectNamePlural: string;
  value?: ObjectRecord;
  foreignKeyFieldValue: string;
} | null;

export type FieldMorphRelationOneToManyValue = {
  objectNameSingular: string;
  objectNamePlural: string;
  value: ObjectRecord[];
}[];

export type Json = ZodHelperLiteral | { [key: string]: Json } | Json[];
export type FieldJsonValue = Record<string, Json> | Json[] | null;

export type FieldRichTextValue = {
  tiptap?: string | null;
  markdown?: string | null;
  blocknote?: string | null;
  files?: FieldFilesValue[] | null;
};

const FieldActorSourceSchema = z.union([
  z.literal(doNotTranslate('API')),
  z.literal('IMPORT'),
  z.literal('EMAIL'),
  z.literal('CALENDAR'),
  z.literal('MANUAL'),
  z.literal('SYSTEM'),
  z.literal('WORKFLOW'),
  z.literal('WEBHOOK'),
  z.literal('AGENT'),
  z.literal('APPLICATION'),
]);

export const FieldActorValueSchema = z.object({
  source: FieldActorSourceSchema,
  workspaceMemberId: z.string().nullable(),
  name: z.string(),
  context: z
    .object({
      // GraphQL ActorContext returns provider: null for MANUAL/SYSTEM/… actors
      provider: z.enum(ConnectedAccountProvider).nullish(),
      applicationId: z.string().nullish(),
    })
    .nullable(),
});
export type FieldActorValue = z.infer<typeof FieldActorValueSchema>;

export type FieldActorForInputValue = Pick<
  FieldActorValue,
  'context' | 'source'
>;

export type FieldArrayValue = string[];

export type PhoneRecord = {
  number: string;
  callingCode: string;
  countryCode: string;
  category?: string | null;
};

export type PhoneRecordNullable = {
  number: string | null;
  callingCode: string | null;
  countryCode: string | null;
  category?: string | null;
};

export type FieldPhonesValue = {
  primaryPhoneNumber: string | null;
  primaryPhoneCountryCode: string | null;
  primaryPhoneCallingCode?: string | null;
  primaryPhoneCategory?: string | null;
  additionalPhones?: PhoneRecordNullable[] | null;
};

export type FieldFilesValue = {
  fileId: string;
  label: string;
  extension?: string;
  url?: string;
  fileCategory?: FileCategory;
  isDeleted?: boolean;
};
