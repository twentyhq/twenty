import { ObjectViewsLoadEffect } from '@/views/components/ObjectViewsLoadEffect';
import { type WorkflowCreateRecordAction } from '@/workflow/types/Workflow';
import { WorkflowStepBody } from '@/workflow/workflow-steps/components/WorkflowStepBody';
import { WorkflowStepFooter } from '@/workflow/workflow-steps/components/WorkflowStepFooter';
import { WorkflowRecordActionFieldInput } from '@/workflow/workflow-steps/workflow-actions/components/WorkflowRecordActionFieldInput';
import { WorkflowRecordActionObjectSelect } from '@/workflow/workflow-steps/workflow-actions/components/WorkflowRecordActionObjectSelect';
import { useRecordActionForm } from '@/workflow/workflow-steps/workflow-actions/hooks/useRecordActionForm';
import { type WorkflowActionEditorProps } from '@/workflow/workflow-steps/workflow-actions/types/WorkflowActionEditorProps';
import { getRecordActionFormFieldValue } from '@/workflow/workflow-steps/workflow-actions/utils/getRecordActionFormFieldValue';
import { isDefined } from 'twenty-shared/utils';
import { Separator } from 'twenty-ui/primitives/layout';

type WorkflowEditActionCreateRecordProps =
  WorkflowActionEditorProps<WorkflowCreateRecordAction>;

export const WorkflowEditActionCreateRecord = ({
  action,
  actionOptions,
}: WorkflowEditActionCreateRecordProps) => {
  const {
    formData,
    objectMetadataItem,
    fieldDefinitions,
    handleObjectChange,
    handleFieldChange,
    handleFieldClear,
  } = useRecordActionForm({ action, actionOptions });

  return (
    <>
      {isDefined(objectMetadataItem) && (
        <ObjectViewsLoadEffect objectMetadataId={objectMetadataItem.id} />
      )}
      <WorkflowStepBody>
        <WorkflowRecordActionObjectSelect
          dropdownId="workflow-create-record-object-name"
          disabled={actionOptions.readonly}
          value={formData.objectName}
          onChange={handleObjectChange}
        />

        <Separator />

        {fieldDefinitions.map((fieldDefinition) => {
          const { fieldName } = fieldDefinition.metadata;

          return (
            <WorkflowRecordActionFieldInput
              key={fieldName}
              defaultValue={getRecordActionFormFieldValue({
                formData,
                fieldDefinition,
              })}
              field={fieldDefinition}
              onChange={(value) => handleFieldChange(fieldName, value)}
              onClear={() => handleFieldClear(fieldName)}
              readonly={actionOptions.readonly}
            />
          );
        })}
      </WorkflowStepBody>
      {!actionOptions.readonly && <WorkflowStepFooter stepId={action.id} />}
    </>
  );
};
