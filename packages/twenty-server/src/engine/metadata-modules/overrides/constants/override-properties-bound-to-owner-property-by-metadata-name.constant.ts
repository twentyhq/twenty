import { type AllMetadataName } from 'twenty-shared/metadata';

// These overrides only make sense next to the owner's value they were written for
export const OVERRIDE_PROPERTIES_BOUND_TO_OWNER_PROPERTY_BY_METADATA_NAME: Partial<
  Record<
    AllMetadataName,
    { ownerProperty: string; overrideProperties: readonly string[] }
  >
> = {
  viewSort: {
    ownerProperty: 'fieldMetadataUniversalIdentifier',
    overrideProperties: [
      'subFieldName',
      'relationTargetFieldMetadataUniversalIdentifier',
    ],
  },
};
