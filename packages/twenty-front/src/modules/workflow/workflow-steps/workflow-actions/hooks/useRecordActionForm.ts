import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { formatFieldMetadataItemAsFieldDefinition } from '@/object-metadata/utils/formatFieldMetadataItemAsFieldDefinition';
import { useViewOrDefaultView } from '@/views/hooks/useViewOrDefaultView';
import {
  type WorkflowCreateRecordAction,
  type WorkflowUpsertRecordAction,
} from '@/workflow/types/Workflow';
import { useDebouncedActionSettingsSave } from '@/workflow/workflow-steps/workflow-actions/hooks/useDebouncedActionSettingsSave';
import { type WorkflowActionEditorProps } from '@/workflow/workflow-steps/workflow-actions/types/WorkflowActionEditorProps';
import {
  buildUpdatedRecordActionFormData,
  type RecordActionFormData,
} from '@/workflow/workflow-steps/workflow-actions/utils/buildUpdatedRecordActionFormData';
import { shouldDisplayFormField } from '@/workflow/workflow-steps/workflow-actions/utils/shouldDisplayFormField';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { type JsonValue } from 'type-fest';

type SortableField = { name: string; viewFieldPosition?: number };

const sortFieldsWithIdFirst = (a: SortableField, b: SortableField) => {
  if (a.name === 'id') {
    return -1;
  }

  if (b.name === 'id') {
    return 1;
  }

  if (isDefined(a.viewFieldPosition) && isDefined(b.viewFieldPosition)) {
    return a.viewFieldPosition - b.viewFieldPosition;
  }

  if (isDefined(a.viewFieldPosition)) {
    return -1;
  }

  if (isDefined(b.viewFieldPosition)) {
    return 1;
  }

  return 0;
};

export const useRecordActionForm = <
  TAction extends WorkflowCreateRecordAction | WorkflowUpsertRecordAction,
>({
  action,
  actionOptions,
}: WorkflowActionEditorProps<TAction>) => {
  const [formData, setFormData] = useState<RecordActionFormData>({
    objectName: action.settings.input.objectName,
    ...action.settings.input.objectRecord,
  });

  const { objectMetadataItems } = useObjectMetadataItems();

  const objectMetadataItem = objectMetadataItems.find(
    (item) => item.nameSingular === formData.objectName,
  );

  const { view: indexView } = useViewOrDefaultView({
    objectMetadataItemId: objectMetadataItem?.id ?? '',
  });

  const fieldMetadataItems = (objectMetadataItem?.fields ?? [])
    .filter((fieldMetadataItem) =>
      shouldDisplayFormField({ fieldMetadataItem, actionType: action.type }),
    )
    .map((fieldMetadataItem) => ({
      ...fieldMetadataItem,
      viewFieldPosition: indexView?.viewFields.find(
        (viewField) => viewField.fieldMetadataId === fieldMetadataItem.id,
      )?.position,
    }))
    .sort(sortFieldsWithIdFirst);

  const fieldDefinitions = isDefined(objectMetadataItem)
    ? fieldMetadataItems.map((field) =>
        formatFieldMetadataItemAsFieldDefinition({
          field,
          objectMetadataItem,
          showLabel: true,
          labelWidth: 90,
        }),
      )
    : [];

  const saveSettings = useDebouncedActionSettingsSave<TAction>({
    action,
    actionOptions,
  });

  const updateFormData = (newFormData: RecordActionFormData) => {
    setFormData(newFormData);

    const { objectName, ...objectRecord } = newFormData;

    saveSettings({
      input: { objectName, objectRecord },
    } as Partial<TAction['settings']>);
  };

  const handleObjectChange = (objectName: string) =>
    updateFormData({ objectName });

  const handleFieldChange = (fieldName: string, updatedValue: JsonValue) => {
    const fieldDefinition = fieldDefinitions.find(
      (definition) => definition.metadata.fieldName === fieldName,
    );

    if (!isDefined(fieldDefinition)) {
      return;
    }

    updateFormData(
      buildUpdatedRecordActionFormData({
        formData,
        fieldName,
        fieldDefinition,
        updatedValue,
      }),
    );
  };

  const handleFieldClear = (fieldName: string) => {
    const newFormData: RecordActionFormData = { ...formData };
    delete newFormData[fieldName];

    updateFormData(newFormData);
  };

  return {
    formData,
    objectMetadataItem,
    fieldMetadataItems,
    fieldDefinitions,
    handleObjectChange,
    handleFieldChange,
    handleFieldClear,
  };
};
