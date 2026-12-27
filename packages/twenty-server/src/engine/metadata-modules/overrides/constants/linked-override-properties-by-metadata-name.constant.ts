import { type AllMetadataName } from 'twenty-shared/metadata';

// Overridden together, so the owner's values never mix with the workspace's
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
