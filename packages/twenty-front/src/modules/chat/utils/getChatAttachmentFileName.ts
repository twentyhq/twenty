import { isNonEmptyString } from '@sniptt/guards';

import { type FieldFilesValue } from '@/object-record/record-field/ui/types/FieldMetadata';

export const getChatAttachmentFileName = ({
  label,
  extension,
}: Pick<FieldFilesValue, 'label' | 'extension'>) =>
  isNonEmptyString(extension) &&
  !label.toLowerCase().endsWith(extension.toLowerCase())
    ? `${label}${extension}`
    : label;
