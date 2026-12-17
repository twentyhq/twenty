import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { formatFieldMetadataItemAsFieldDefinition } from '@/object-metadata/utils/formatFieldMetadataItemAsFieldDefinition';
import { type FieldDefinition } from '@/object-record/record-field/ui/types/FieldDefinition';
import { type FieldRelationMetadata } from '@/object-record/record-field/ui/types/FieldMetadata';
import { getJunctionConfig } from '@/object-record/record-field/ui/utils/junction/getJunctionConfig';
import { FormFieldInputContainer } from '@/ui/input/components/FormFieldInputContainer';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import {
  buildUpdatedRecordActionFormData,
  type RecordActionFieldValues,
} from '@/workflow/workflow-steps/workflow-actions/utils/buildUpdatedRecordActionFormData';
import { getRecordActionFormFieldValue } from '@/workflow/workflow-steps/workflow-actions/utils/getRecordActionFormFieldValue';
import { WorkflowRecordFieldInput } from '@/workflow/workflow-steps/workflow-actions/components/WorkflowRecordFieldInput';
import { WorkflowVariablePicker } from '@/workflow/workflow-variables/components/WorkflowVariablePicker';
import { isArray } from '@sniptt/guards';
import { isDefined, isPlainObject } from 'twenty-shared/utils';
import { Field } from 'twenty-ui/primitives/input';
import { type JsonObject, type JsonValue } from 'type-fest';

type WorkflowJunctionRelationFieldInputProps = {
  field: FieldDefinition<FieldRelationMetadata>;
  defaultValue: JsonValue | undefined;
  onChange: (value: JsonValue) => void;
  readonly?: boolean;
};

const WorkflowRecordListVariablePicker: VariablePickerComponent = ({
  instanceId,
  disabled,
  onVariableSelect,
  shouldDisplayRecordObjects,
  shouldDisplayRecordFields,
  objectNameSingularsToSelect,
}) => (
  <WorkflowVariablePicker
    instanceId={instanceId}
    disabled={disabled}
    onVariableSelect={onVariableSelect}
    shouldDisplayRecordObjects={shouldDisplayRecordObjects}
    shouldDisplayRecordFields={shouldDisplayRecordFields}
    shouldDisplayRecordLists
    objectNameSingularsToSelect={objectNameSingularsToSelect}
  />
);

export const WorkflowJunctionRelationFieldInput = ({
  field,
  defaultValue,
  onChange,
  readonly,
}: WorkflowJunctionRelationFieldInputProps) => {
  const { objectMetadataItems } = useObjectMetadataItems();

  const junctionObjectMetadataItem = objectMetadataItems.find(
    (objectMetadataItem) =>
      objectMetadataItem.id === field.metadata.relationObjectMetadataId,
  );

  const [targetFieldMetadataItem] =
    getJunctionConfig({
      settings: field.metadata.settings,
      relationObjectMetadataId: field.metadata.relationObjectMetadataId,
      relationTargetFieldMetadataId: field.metadata.relationFieldMetadataId,
      objectMetadataItems,
    })?.targetFields ?? [];

  if (
    !isDefined(junctionObjectMetadataItem) ||
    !isDefined(targetFieldMetadataItem)
  ) {
    return null;
  }

  const targetFieldDefinition = formatFieldMetadataItemAsFieldDefinition({
    field: targetFieldMetadataItem,
    objectMetadataItem: junctionObjectMetadataItem,
  });

  const junctionRecords: RecordActionFieldValues[] = isArray(defaultValue)
    ? defaultValue.filter((junctionRecord): junctionRecord is JsonObject =>
        isPlainObject(junctionRecord),
      )
    : [];

  const displayedJunctionRecords = readonly
    ? junctionRecords
    : [...junctionRecords, {}];

  const replaceJunctionRecordAt = ({
    index,
    replacingJunctionRecords,
  }: {
    index: number;
    replacingJunctionRecords: RecordActionFieldValues[];
  }) =>
    onChange([
      ...junctionRecords.slice(0, index),
      ...replacingJunctionRecords,
      ...junctionRecords.slice(index + 1),
    ]);

  const handleJunctionRecordChange = ({
    index,
    junctionRecord,
    updatedValue,
  }: {
    index: number;
    junctionRecord: RecordActionFieldValues;
    updatedValue: JsonValue;
  }) => {
    if (!isDefined(updatedValue)) {
      replaceJunctionRecordAt({ index, replacingJunctionRecords: [] });
      return;
    }

    replaceJunctionRecordAt({
      index,
      replacingJunctionRecords: [
        buildUpdatedRecordActionFormData({
          formData: junctionRecord,
          fieldName: targetFieldDefinition.metadata.fieldName,
          fieldDefinition: targetFieldDefinition,
          updatedValue,
        }),
      ],
    });
  };

  return (
    <FormFieldInputContainer>
      <Field.Label>{field.label}</Field.Label>
      {displayedJunctionRecords.map((junctionRecord, index) => (
        <WorkflowRecordFieldInput
          key={index}
          field={{ ...targetFieldDefinition, label: '' }}
          defaultValue={getRecordActionFormFieldValue({
            formData: junctionRecord,
            fieldDefinition: targetFieldDefinition,
          })}
          onChange={(updatedValue) =>
            handleJunctionRecordChange({ index, junctionRecord, updatedValue })
          }
          onClear={() =>
            replaceJunctionRecordAt({ index, replacingJunctionRecords: [] })
          }
          VariablePicker={WorkflowRecordListVariablePicker}
          readonly={readonly}
        />
      ))}
    </FormFieldInputContainer>
  );
};
