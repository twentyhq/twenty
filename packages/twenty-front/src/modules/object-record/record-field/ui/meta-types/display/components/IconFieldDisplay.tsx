import { isNonEmptyString } from '@sniptt/guards';
import { useContext } from 'react';
import { useIcons } from 'twenty-ui/icon/provider';
import { useTheme } from 'twenty-ui/theme';

import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { type FieldIconValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { useRecordFieldValue } from '@/object-record/record-store/hooks/useRecordFieldValue';
import { ColoredIcon } from '@/ui/icon/components/ColoredIcon';

export const IconFieldDisplay = () => {
  const { recordId, fieldDefinition } = useContext(FieldContext);
  const theme = useTheme();
  const { getIcon } = useIcons();

  const fieldValue = useRecordFieldValue<FieldIconValue | null>(
    recordId,
    fieldDefinition.metadata.fieldName,
    fieldDefinition,
  );

  if (!isNonEmptyString(fieldValue?.name)) {
    return null;
  }

  return (
    <ColoredIcon
      Icon={getIcon(fieldValue.name)}
      color={fieldValue.color}
      stroke={theme.icon.stroke.sm}
    />
  );
};
