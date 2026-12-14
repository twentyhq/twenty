import { type InputSize } from 'twenty-ui/primitives/input';
import { useContext } from 'react';

import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { isFieldFullName } from '@/object-record/record-field/ui/types/guards/isFieldFullName';
import { isFieldText } from '@/object-record/record-field/ui/types/guards/isFieldText';
import { RecordTitleCellTextFieldInput } from '@/object-record/record-title-cell/components/RecordTitleCellTextFieldInput';
import { RecordTitleFullNameFieldInput } from '@/object-record/record-title-cell/components/RecordTitleFullNameFieldInput';
import { doNotTranslate } from 'twenty-shared/i18n';

type RecordTitleCellFieldInputProps = {
  instanceId: string;
  sizeVariant?: InputSize;
};

export const RecordTitleCellFieldInput = ({
  instanceId,
  sizeVariant,
}: RecordTitleCellFieldInputProps) => {
  const { fieldDefinition } = useContext(FieldContext);

  if (!isFieldText(fieldDefinition) && !isFieldFullName(fieldDefinition)) {
    throw new Error(
      doNotTranslate('Field definition is not a text or full name field'),
    );
  }

  return (
    <>
      {isFieldText(fieldDefinition) ? (
        <RecordTitleCellTextFieldInput
          instanceId={instanceId}
          sizeVariant={sizeVariant}
        />
      ) : isFieldFullName(fieldDefinition) ? (
        <RecordTitleFullNameFieldInput sizeVariant={sizeVariant} />
      ) : null}
    </>
  );
};
