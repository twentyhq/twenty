export type UUIDFilterValue = string;

export type IsFilter = 'NULL' | 'NOT_NULL';

export type UUIDFilter = {
  eq?: UUIDFilterValue;
  gt?: UUIDFilterValue;
  gte?: UUIDFilterValue;
  in?: UUIDFilterValue[];
  lt?: UUIDFilterValue;
  lte?: UUIDFilterValue;
  neq?: UUIDFilterValue;
  is?: IsFilter;
};

export type RelationFilter = {
  is?: IsFilter;
  in?: UUIDFilterValue[];
};

export type BooleanFilter = {
  eq?: boolean;
  is?: IsFilter;
};

export type StringFilter = {
  eq?: string;
  gt?: string;
  gte?: string;
  in?: string[];
  lt?: string;
  lte?: string;
  neq?: string;
  startsWith?: string;
  like?: string;
  ilike?: string;
  regex?: string;
  iregex?: string;
  is?: IsFilter;
};

export type RatingFilter = {
  eq?: string;
  in?: string[];
  is?: IsFilter;
  gt?: string;
  gte?: string;
  lt?: string;
  lte?: string;
};

export type FloatFilter = {
  eq?: number;
  gt?: number;
  gte?: number;
  in?: number[];
  lt?: number;
  lte?: number;
  neq?: number;
  is?: IsFilter;
};

export type DateFilter = {
  eq?: string;
  gt?: string;
  gte?: string;
  in?: string[];
  lt?: string;
  lte?: string;
  neq?: string;
  is?: IsFilter;
};

export type DateTimeFilter = {
  eq?: string;
  gt?: string;
  gte?: string;
  in?: string[];
  lt?: string;
  lte?: string;
  neq?: string;
  is?: IsFilter;
};

export type FieldReferenceFilterOperator =
  | 'gtField'
  | 'gteField'
  | 'ltField'
  | 'lteField';

// "field" on the same record, or "relation.field" through the relation back to
// the record a relation filter starts from
export type FieldReferenceFilter = {
  [Operator in FieldReferenceFilterOperator]?: string;
};

export type CurrencyFilter = {
  amountMicros?: FloatFilter;
  currencyCode?: SelectFilter;
};

export type UrlFilter = {
  url?: StringFilter;
  label?: StringFilter;
};

export type FullNameFilter = {
  firstName?: StringFilter;
  lastName?: StringFilter;
};

export type IconFilter = {
  name?: StringFilter;
  color?: StringFilter;
  backgroundColor?: StringFilter;
};

export type AvatarFilter = {
  iconName?: StringFilter;
  iconColor?: StringFilter;
  emoji?: StringFilter;
  backgroundColor?: StringFilter;
  files?: RawJsonFilter;
};

export type AddressFilter = {
  addressStreet1?: StringFilter;
  addressStreet2?: StringFilter;
  addressCity?: StringFilter;
  addressState?: StringFilter;
  addressCountry?: StringFilter;
  addressPostcode?: StringFilter;
};

export type LinksFilter = {
  primaryLinkUrl?: StringFilter;
  primaryLinkLabel?: StringFilter;
  secondaryLinks?: RawJsonFilter;
};

export type ActorFilter = {
  name?: StringFilter;
  source?: SelectFilter;
  workspaceMemberId?: UUIDFilter;
};

export type EmailsFilter = {
  primaryEmail?: StringFilter;
  additionalEmails?: RawJsonFilter;
};

export type PhonesFilter = {
  primaryPhoneNumber?: StringFilter;
  primaryPhoneCallingCode?: StringFilter;
  additionalPhones?: RawJsonFilter;
};

export type SelectFilter = {
  is?: IsFilter;
  in?: string[];
  eq?: string;
  neq?: string;
  gt?: string;
  gte?: string;
  lt?: string;
  lte?: string;
};

export type MultiSelectFilter = {
  is?: IsFilter;
  isEmptyArray?: boolean;
  containsAny?: string[];
};

export type ArrayFilter = {
  is?: IsFilter;
  isEmptyArray?: boolean;
  containsIlike?: string;
};

export type RawJsonFilter = {
  like?: string;
  ilike?: string;
  is?: IsFilter;
};

export type FilesFilter = {
  like?: string;
  ilike?: string;
  is?: IsFilter;
};

export type RichTextLeafFilter = {
  ilike?: string;
};

export type RichTextFilter = {
  blocknote?: RichTextLeafFilter;
  markdown?: RichTextLeafFilter;
};

export type TSVectorFilter = {
  search: string;
};

export type LeafFilter =
  | UUIDFilter
  | StringFilter
  | FloatFilter
  | DateFilter
  | DateTimeFilter
  | FieldReferenceFilter
  | CurrencyFilter
  | UrlFilter
  | FullNameFilter
  | IconFilter
  | AvatarFilter
  | BooleanFilter
  | AddressFilter
  | LinksFilter
  | ActorFilter
  | EmailsFilter
  | PhonesFilter
  | ArrayFilter
  | RawJsonFilter
  | FilesFilter
  | RichTextFilter
  | TSVectorFilter
  | undefined;

export type AndObjectRecordFilter = {
  and?: RecordGqlOperationFilter[];
};

export type OrObjectRecordFilter = {
  or?: RecordGqlOperationFilter[] | RecordGqlOperationFilter;
};

export type NotObjectRecordFilter = {
  not?: RecordGqlOperationFilter;
};

export type LeafObjectRecordFilter = {
  [fieldName: string]: LeafFilter;
};

export type RelationObjectRecordFilter = {
  [fieldName: string]: LeafFilter | RecordGqlOperationFilter;
};

export type RecordGqlOperationFilter =
  | LeafObjectRecordFilter
  | RelationObjectRecordFilter
  | AndObjectRecordFilter
  | OrObjectRecordFilter
  | NotObjectRecordFilter;
