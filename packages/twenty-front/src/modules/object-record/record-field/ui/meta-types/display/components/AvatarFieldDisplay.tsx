import { useContext } from 'react';

import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { type FieldAvatarValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { useRecordFieldValue } from '@/object-record/record-store/hooks/useRecordFieldValue';
import { AvatarDisplay } from '@/ui/field/display/components/AvatarDisplay';

export const AvatarFieldDisplay = () => {
  const { recordId, fieldDefinition } = useContext(FieldContext);

  const fieldValue = useRecordFieldValue<FieldAvatarValue | null>(
    recordId,
    fieldDefinition.metadata.fieldName,
    fieldDefinition,
  );

  return (
    <AvatarDisplay
      iconName={fieldValue?.iconName}
      iconColor={fieldValue?.iconColor}
      emoji={fieldValue?.emoji}
      backgroundColor={fieldValue?.backgroundColor}
      imageUrl={fieldValue?.files?.[0]?.url}
    />
  );
};
