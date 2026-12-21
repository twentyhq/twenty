import { useContext } from 'react';

import { useRecordFieldValue } from '@/object-record/record-store/hooks/useRecordFieldValue';
import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { isFieldText } from '@/object-record/record-field/ui/types/guards/isFieldText';

export const useTextFieldDisplay = () => {
  const { recordId, fieldDefinition, displayedMaxRows } =
    useContext(FieldContext);

  const fieldName = fieldDefinition.metadata.fieldName;

  const fieldValue =
    useRecordFieldValue<string | undefined>(
      recordId,
      fieldName,
      fieldDefinition,
    ) ?? '';

  const displayedMaxRowsFromSettings = isFieldText(fieldDefinition)
    ? fieldDefinition.metadata.settings?.displayedMaxRows
    : undefined;

  return {
    fieldValue,
    displayedMaxRows: displayedMaxRows || displayedMaxRowsFromSettings,
  };
};
