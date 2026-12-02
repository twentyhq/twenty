import { type FieldMetadataType } from '@/types';
import { isFieldMetadataDateKind } from '@/utils/fieldMetadata/isFieldMetadataDateKind';
import { isFieldMetadataSupportedInGroupBy } from '@/utils/fieldMetadata/isFieldMetadataSupportedInGroupBy';

export const isFieldMetadataItemAvailableAsCalendarField = (field: {
  type: FieldMetadataType;
  name: string;
  isActive?: boolean | null;
  isSystem?: boolean | null;
}) =>
  field.isActive === true &&
  isFieldMetadataDateKind(field.type) &&
  isFieldMetadataSupportedInGroupBy({
    ...field,
    isSystem: field.isSystem ?? false,
  });
