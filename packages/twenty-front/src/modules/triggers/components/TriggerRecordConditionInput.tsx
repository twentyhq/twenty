import { type ComponentProps } from 'react';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { TriggerConditionInput } from '@/triggers/components/TriggerConditionInput';
import { compileRecordTriggerCondition } from '@/triggers/utils/compileRecordTriggerCondition';
import { useValidationRuleFields } from '@/validation-rules/hooks/useValidationRuleFields';

type TriggerRecordConditionInputProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
} & Pick<
  ComponentProps<typeof TriggerConditionInput>,
  'condition' | 'onConditionChange' | 'isReadOnly'
>;

export const TriggerRecordConditionInput = ({
  objectMetadataItem,
  condition,
  onConditionChange,
  isReadOnly,
}: TriggerRecordConditionInputProps) => {
  const { fields, editorFields } = useValidationRuleFields({
    objectMetadataItem,
  });

  return (
    <TriggerConditionInput
      condition={condition}
      onConditionChange={onConditionChange}
      isReadOnly={isReadOnly}
      fields={fields}
      editorFields={editorFields}
      compileExpression={compileRecordTriggerCondition}
    />
  );
};
