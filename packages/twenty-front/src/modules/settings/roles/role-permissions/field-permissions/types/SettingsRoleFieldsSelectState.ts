import { type MessageDescriptor } from '@lingui/core';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';

export type SettingsRoleFieldsSelectState = {
  fieldMetadataItems: FieldMetadataItem[];
  allowedFieldIds: string[];
  lockedReasonByFieldId: Record<string, MessageDescriptor>;
};
