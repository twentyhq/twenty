import { WorkflowRecordActionObjectSelect } from '@/workflow/workflow-steps/workflow-actions/components/WorkflowRecordActionObjectSelect';
import { useDebouncedActionSettingsSave } from '@/workflow/workflow-steps/workflow-actions/hooks/useDebouncedActionSettingsSave';
import { type WorkflowActionEditorProps } from '@/workflow/workflow-steps/workflow-actions/types/WorkflowActionEditorProps';
import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { formatFieldMetadataItemAsFieldDefinition } from '@/object-metadata/utils/formatFieldMetadataItemAsFieldDefinition';
import { FormSingleRecordPicker } from '@/object-record/record-field/ui/form-types/components/FormSingleRecordPicker';
import { isFieldRelation } from '@/object-record/record-field/ui/types/guards/isFieldRelation';
import { ObjectFieldsMultiSelect } from '@/object-metadata/components/ObjectFieldsMultiSelect';
import { type WorkflowUpdateRecordAction } from '@/workflow/types/Workflow';
import { WorkflowStepBody } from '@/workflow/workflow-steps/components/WorkflowStepBody';
import { WorkflowStepFooter } from '@/workflow/workflow-steps/components/WorkflowStepFooter';
import { WorkflowRecordActionFieldInput } from '@/workflow/workflow-steps/workflow-actions/components/WorkflowRecordActionFieldInput';
import { type UpdateRecordFormData } from '@/workflow/workflow-steps/workflow-actions/types/UpdateRecordFormData';
import { shouldDisplayFormField } from '@/workflow/workflow-steps/workflow-actions/utils/shouldDisplayFormField';
import { WorkflowVariablePicker } from '@/workflow/workflow-variables/components/WorkflowVariablePicker';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { Separator } from 'twenty-ui/primitives/layout';
import { type JsonValue } from 'type-fest';
import { RelationType } from '~/generated-metadata/graphql';
import { useLingui } from '@lingui/react/macro';

type WorkflowEditActionUpdateRecordProps =
  WorkflowActionEditorProps<WorkflowUpdateRecordAction>;

export const WorkflowEditActionUpdateRecord = ({
  action,
  actionOptions,
}: WorkflowEditActionUpdateRecordProps) => {
  const { t } = useLingui();
  const { activeNonSystemObjectMetadataItems } =
    useFilteredObjectMetadataItems();

  const [formData, setFormData] = useState<UpdateRecordFormData>({
    objectNameSingular: action.settings.input.objectName,
    objectRecordId: action.settings.input.objectRecordId,
    fieldsToUpdate: action.settings.input.fieldsToUpdate ?? [],
    ...action.settings.input.objectRecord,
  });

  const isFormDisabled = actionOptions.readonly ?? false;

  const saveSettings = useDebouncedActionSettingsSave({
    action,
    actionOptions,
  });

  const updateFormData = (newFormData: UpdateRecordFormData) => {
    setFormData(newFormData);

    const {
      objectNameSingular,
      objectRecordId,
      fieldsToUpdate,
      ...objectRecord
    } = newFormData;

    saveSettings({
      input: {
        objectName: objectNameSingular,
        objectRecordId: objectRecordId ?? '',
        fieldsToUpdate,
        objectRecord,
      },
    });
  };

  const handleFieldChange = (
    fieldName: keyof UpdateRecordFormData,
    updatedValue: JsonValue,
  ) => {
    updateFormData({
      ...formData,
      [fieldName]: updatedValue,
    });
  };

  const handleFieldClear = (fieldName: keyof UpdateRecordFormData) => {
    const newFormData: UpdateRecordFormData = { ...formData };
    delete newFormData[fieldName];

    updateFormData(newFormData);
  };

  const selectedObjectMetadataItem = activeNonSystemObjectMetadataItems.find(
    (item) => item.nameSingular === formData.objectNameSingular,
  );

  const objectNameSingular = selectedObjectMetadataItem?.nameSingular;

  const inlineFieldMetadataItems = selectedObjectMetadataItem?.fields
    .filter((fieldMetadataItem) =>
      shouldDisplayFormField({
        fieldMetadataItem,
        actionType: 'UPDATE_RECORD',
      }),
    )
    .sort((fieldMetadataItemA, fieldMetadataItemB) =>
      fieldMetadataItemA.name.localeCompare(fieldMetadataItemB.name),
    );

  const inlineFieldDefinitions = isDefined(selectedObjectMetadataItem)
    ? inlineFieldMetadataItems?.map((fieldMetadataItem) =>
        formatFieldMetadataItemAsFieldDefinition({
          field: fieldMetadataItem,
          objectMetadataItem: selectedObjectMetadataItem,
          showLabel: true,
          labelWidth: 90,
        }),
      )
    : [];

  return (
    <>
      <WorkflowStepBody>
        <WorkflowRecordActionObjectSelect
          dropdownId="workflow-update-record-object-name"
          disabled={isFormDisabled}
          value={formData.objectNameSingular}
          onChange={(updatedObjectName) => {
            updateFormData({
              objectNameSingular: updatedObjectName,
              objectRecordId: '',
              fieldsToUpdate: [],
            });
          }}
        />

        <Separator />

        {isDefined(objectNameSingular) && (
          <FormSingleRecordPicker
            testId="workflow-update-record-object-record-id"
            label={t`Record`}
            onChange={(objectRecordId) =>
              handleFieldChange('objectRecordId', objectRecordId)
            }
            objectNameSingulars={[objectNameSingular]}
            defaultValue={formData.objectRecordId}
            disabled={isFormDisabled}
            VariablePicker={WorkflowVariablePicker}
          />
        )}

        {isDefined(selectedObjectMetadataItem) && (
          <ObjectFieldsMultiSelect
            label={t`Fields to update`}
            placeholder={t`Select fields to update`}
            objectMetadataItem={selectedObjectMetadataItem}
            handleFieldsChange={(fieldsToUpdate) =>
              handleFieldChange('fieldsToUpdate', fieldsToUpdate)
            }
            readonly={isFormDisabled ?? false}
            defaultFields={formData.fieldsToUpdate}
            actionType="UPDATE_RECORD"
          />
        )}

        <Separator />

        {formData.fieldsToUpdate.map((fieldName) => {
          const fieldDefinition = inlineFieldDefinitions?.find((definition) => {
            const isFieldRelationManyToOne =
              isFieldRelation(definition) &&
              definition.metadata.relationType === RelationType.MANY_TO_ONE;

            const value = isFieldRelationManyToOne
              ? doNotTranslate(`${definition.metadata.fieldName}Id`)
              : definition.metadata.fieldName;

            return value === fieldName;
          });

          if (!isDefined(fieldDefinition)) {
            return null;
          }

          const currentValue = formData[fieldName] as JsonValue;

          return (
            <WorkflowRecordActionFieldInput
              key={fieldName}
              defaultValue={currentValue}
              field={fieldDefinition}
              onChange={(value) => {
                handleFieldChange(fieldName, value);
              }}
              onClear={() => {
                handleFieldClear(fieldName);
              }}
              readonly={isFormDisabled}
            />
          );
        })}
      </WorkflowStepBody>
      {!actionOptions.readonly && <WorkflowStepFooter stepId={action.id} />}
    </>
  );
};
