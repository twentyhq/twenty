import { WorkflowRecordActionObjectSelect } from '@/workflow/workflow-steps/workflow-actions/components/WorkflowRecordActionObjectSelect';
import { useRecordActionForm } from '@/workflow/workflow-steps/workflow-actions/hooks/useRecordActionForm';
import { type WorkflowActionEditorProps } from '@/workflow/workflow-steps/workflow-actions/types/WorkflowActionEditorProps';
import { FormFieldInput } from '@/object-record/record-field/ui/components/FormFieldInput';
import { FormSingleRecordPicker } from '@/object-record/record-field/ui/form-types/components/FormSingleRecordPicker';
import { isFieldRelationManyToOne } from '@/object-record/record-field/ui/types/guards/isFieldRelationManyToOne';
import { ObjectFieldsMultiSelect } from '@/object-metadata/components/ObjectFieldsMultiSelect';
import { type WorkflowUpsertRecordAction } from '@/workflow/types/Workflow';
import { WorkflowStepBody } from '@/workflow/workflow-steps/components/WorkflowStepBody';
import { WorkflowStepFooter } from '@/workflow/workflow-steps/components/WorkflowStepFooter';
import { type RelationManyToOneField } from '@/workflow/workflow-steps/workflow-actions/utils/buildUpdatedRecordActionFormData';
import { WorkflowVariablePicker } from '@/workflow/workflow-variables/components/WorkflowVariablePicker';
import { isDefined } from 'twenty-shared/utils';
import { Separator } from 'twenty-ui/primitives/layout';
import { type JsonValue } from 'type-fest';
import { useLingui } from '@lingui/react/macro';
import { ObjectViewsLoadEffect } from '@/views/components/ObjectViewsLoadEffect';

type WorkflowEditActionUpsertRecordProps =
  WorkflowActionEditorProps<WorkflowUpsertRecordAction>;

export const WorkflowEditActionUpsertRecord = ({
  action,
  actionOptions,
}: WorkflowEditActionUpsertRecordProps) => {
  const { t } = useLingui();
  const {
    formData,
    objectMetadataItem,
    fieldMetadataItems,
    fieldDefinitions,
    handleObjectChange,
    handleFieldChange,
    handleFieldClear,
  } = useRecordActionForm({ action, actionOptions });

  const isFormDisabled = actionOptions.readonly ?? false;
  const objectLabelSingular = objectMetadataItem?.labelSingular;

  const uniqueFieldMetadataItems = fieldMetadataItems.filter(
    (fieldMetadataItem) =>
      fieldMetadataItem.isUnique || fieldMetadataItem.name === 'id',
  );

  return (
    <>
      {isDefined(objectMetadataItem) && (
        <ObjectViewsLoadEffect objectMetadataId={objectMetadataItem.id} />
      )}
      <WorkflowStepBody>
        <WorkflowRecordActionObjectSelect
          dropdownId="workflow-upsert-record-object-name"
          disabled={isFormDisabled}
          value={formData.objectName}
          onChange={handleObjectChange}
        />

        {isDefined(objectMetadataItem) &&
          uniqueFieldMetadataItems.length > 0 && (
            <ObjectFieldsMultiSelect
              label={t`Unique fields`}
              objectMetadataItem={objectMetadataItem}
              handleFieldsChange={() => {}}
              defaultFields={uniqueFieldMetadataItems.map(
                (fieldMetadataItem) => fieldMetadataItem.name,
              )}
              placeholder={t`Object unique fields`}
              readonly
              hint={t`We match on these fields. If a ${objectLabelSingular ?? ''} already exists, we update it. Otherwise, we create a new one.`}
              actionType="UPSERT_RECORD"
            />
          )}

        <Separator />

        {fieldDefinitions.map((fieldDefinition) => {
          const isIdField = fieldDefinition.metadata.fieldName === 'id';

          if (isIdField) {
            return (
              <FormSingleRecordPicker
                key="id"
                testId="workflow-upsert-record-id"
                label={t`Record (ID)`}
                onChange={(recordId) => {
                  handleFieldChange('id', recordId);
                }}
                onClear={() => {
                  handleFieldClear('id');
                }}
                objectNameSingulars={[formData.objectName]}
                defaultValue={(formData.id as string) ?? ''}
                disabled={isFormDisabled}
                VariablePicker={WorkflowVariablePicker}
              />
            );
          }

          const currentValue = isFieldRelationManyToOne(fieldDefinition)
            ? (
                formData[
                  fieldDefinition.metadata.fieldName
                ] as RelationManyToOneField
              )?.id
            : (formData[fieldDefinition.metadata.fieldName] as JsonValue);

          return (
            <FormFieldInput
              key={fieldDefinition.metadata.fieldName}
              defaultValue={currentValue}
              field={fieldDefinition}
              onChange={(value) => {
                handleFieldChange(fieldDefinition.metadata.fieldName, value);
              }}
              onClear={() => {
                handleFieldClear(fieldDefinition.metadata.fieldName);
              }}
              VariablePicker={WorkflowVariablePicker}
              readonly={isFormDisabled}
            />
          );
        })}
      </WorkflowStepBody>
      {!actionOptions.readonly && <WorkflowStepFooter stepId={action.id} />}
    </>
  );
};
