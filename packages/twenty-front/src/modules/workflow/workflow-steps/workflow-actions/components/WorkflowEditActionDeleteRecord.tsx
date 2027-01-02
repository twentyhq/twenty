import { WorkflowRecordActionObjectSelect } from '@/workflow/workflow-steps/workflow-actions/components/WorkflowRecordActionObjectSelect';
import { useDebouncedActionSettingsSave } from '@/workflow/workflow-steps/workflow-actions/hooks/useDebouncedActionSettingsSave';
import { type WorkflowActionEditorProps } from '@/workflow/workflow-steps/workflow-actions/types/WorkflowActionEditorProps';
import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { FormSingleRecordPicker } from '@/object-record/record-field/ui/form-types/components/FormSingleRecordPicker';
import { type WorkflowDeleteRecordAction } from '@/workflow/types/Workflow';
import { useState } from 'react';

import { WorkflowStepBody } from '@/workflow/workflow-steps/components/WorkflowStepBody';
import { WorkflowStepFooter } from '@/workflow/workflow-steps/components/WorkflowStepFooter';
import { WorkflowVariablePicker } from '@/workflow/workflow-variables/components/WorkflowVariablePicker';
import { isDefined } from 'twenty-shared/utils';
import { Separator } from 'twenty-ui/primitives/layout';
import { type JsonValue } from 'type-fest';
import { useLingui } from '@lingui/react/macro';

type DeleteRecordFormData = {
  objectNameSingular: string;
  objectRecordId: string;
};

type WorkflowEditActionDeleteRecordProps =
  WorkflowActionEditorProps<WorkflowDeleteRecordAction>;

export const WorkflowEditActionDeleteRecord = ({
  action,
  actionOptions,
}: WorkflowEditActionDeleteRecordProps) => {
  const { t } = useLingui();
  const { activeNonSystemObjectMetadataItems } =
    useFilteredObjectMetadataItems();

  const [formData, setFormData] = useState<DeleteRecordFormData>({
    objectNameSingular: action.settings.input.objectName,
    objectRecordId: action.settings.input.objectRecordId,
  });
  const isFormDisabled = actionOptions.readonly;

  const saveSettings = useDebouncedActionSettingsSave({
    action,
    actionOptions,
  });

  const updateFormData = (newFormData: DeleteRecordFormData) => {
    setFormData(newFormData);

    saveSettings({
      input: {
        objectName: newFormData.objectNameSingular,
        objectRecordId: newFormData.objectRecordId ?? '',
      },
    });
  };

  const handleFieldChange = (
    fieldName: keyof DeleteRecordFormData,
    updatedValue: JsonValue,
  ) => {
    updateFormData({
      ...formData,
      [fieldName]: updatedValue,
    });
  };

  const objectNameSingular = activeNonSystemObjectMetadataItems.find(
    (item) => item.nameSingular === formData.objectNameSingular,
  )?.nameSingular;

  return (
    <>
      <WorkflowStepBody>
        <WorkflowRecordActionObjectSelect
          dropdownId="workflow-edit-action-record-delete-object-name"
          disabled={isFormDisabled}
          value={formData.objectNameSingular}
          onChange={(objectNameSingular) => {
            updateFormData({
              objectNameSingular,
              objectRecordId: '',
            });
          }}
        />

        <Separator />

        {isDefined(objectNameSingular) && (
          <FormSingleRecordPicker
            label={t`Record`}
            onChange={(objectRecordId) =>
              handleFieldChange('objectRecordId', objectRecordId)
            }
            objectNameSingulars={[objectNameSingular]}
            defaultValue={formData.objectRecordId}
            testId="workflow-edit-action-record-delete-object-record-id"
            disabled={isFormDisabled}
            VariablePicker={WorkflowVariablePicker}
          />
        )}
      </WorkflowStepBody>
      {!actionOptions.readonly && <WorkflowStepFooter stepId={action.id} />}
    </>
  );
};
