import { type AllMetadataName } from 'twenty-shared/metadata';

// These only make sense together, so they are overridden together: values from
// the owning application never mix with the workspace's
export const LINKED_OVERRIDE_PROPERTIES_BY_METADATA_NAME: Partial<
  Record<AllMetadataName, readonly string[]>
> = {
  viewFilter: [
    'fieldMetadataId',
    'operand',
    'value',
    'subFieldName',
    'relationTargetFieldMetadataId',
  ],
  viewSort: ['subFieldName', 'relationTargetFieldMetadataId'],
};
