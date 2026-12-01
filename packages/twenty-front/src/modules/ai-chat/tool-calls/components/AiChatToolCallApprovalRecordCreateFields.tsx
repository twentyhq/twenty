import { styled } from '@linaria/react';
import { isDefined, isPlainObject } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';
import { type JsonValue } from 'type-fest';

import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { getFieldMetadataItemGqlFieldName } from '@/object-metadata/utils/getFieldMetadataItemGqlFieldName';
import { RecordFormFieldInputs } from '@/object-record/record-form/components/RecordFormFieldInputs';
import { generateEmptyFieldValue } from '@/object-record/utils/generateEmptyFieldValue';
import { FieldMetadataType } from '~/generated-metadata/graphql';

const StyledFields = styled.div`
  display: contents;
`;

const StyledUnknownField = styled.div`
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.sm};
  overflow-wrap: anywhere;
`;

type AiChatToolCallApprovalRecordCreateFieldsProps = {
  formInstanceId: string;
  objectNameSingular: string;
  values: Record<string, unknown>;
  readonly: boolean;
  onChange: (fieldName: string, value: JsonValue) => void;
};

export const AiChatToolCallApprovalRecordCreateFields = ({
  formInstanceId,
  objectNameSingular,
  values,
  readonly,
  onChange,
}: AiChatToolCallApprovalRecordCreateFieldsProps) => {
  const { objectMetadataItem } = useObjectMetadataItem({ objectNameSingular });

  const fieldMetadataItemsByArgumentName = new Map(
    objectMetadataItem.fields.map((fieldMetadataItem) => [
      getFieldMetadataItemGqlFieldName(fieldMetadataItem),
      fieldMetadataItem,
    ]),
  );

  const argumentNames = Object.keys(values).filter(
    (argumentName) => argumentName !== 'id',
  );

  const fieldMetadataItems = argumentNames
    .map((argumentName) => fieldMetadataItemsByArgumentName.get(argumentName))
    .filter(isDefined);

  const unknownArgumentNames = argumentNames.filter(
    (argumentName) => !fieldMetadataItemsByArgumentName.has(argumentName),
  );

  const draftRecord = Object.fromEntries(
    argumentNames.map((argumentName) => {
      const value = values[argumentName];
      const fieldMetadataItem =
        fieldMetadataItemsByArgumentName.get(argumentName);

      if (!isDefined(fieldMetadataItem) || !isPlainObject(value)) {
        return [argumentName, value];
      }

      const emptyValue = generateEmptyFieldValue({ fieldMetadataItem });

      if (!isPlainObject(emptyValue)) {
        return [argumentName, value];
      }

      if (
        fieldMetadataItem.type === FieldMetadataType.PHONES &&
        Array.isArray(value.additionalPhones)
      ) {
        return [
          argumentName,
          {
            ...emptyValue,
            ...value,
            additionalPhones: value.additionalPhones.map((phone) =>
              isPlainObject(phone)
                ? { countryCode: '', callingCode: '', ...phone }
                : phone,
            ),
          },
        ];
      }

      return [argumentName, { ...emptyValue, ...value }];
    }),
  );

  return (
    <StyledFields inert={readonly}>
      <RecordFormFieldInputs
        objectMetadataItem={objectMetadataItem}
        fieldMetadataItems={fieldMetadataItems}
        draftRecord={draftRecord}
        onFieldValueChange={onChange}
        onFieldValueClear={(argumentName) => onChange(argumentName, null)}
        formInstanceId={formInstanceId}
      />
      {unknownArgumentNames.map((argumentName) => (
        <StyledUnknownField key={argumentName}>
          {`${argumentName}: ${JSON.stringify(values[argumentName])}`}
        </StyledUnknownField>
      ))}
    </StyledFields>
  );
};
