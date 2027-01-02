import { useArrayField } from '@/object-record/record-field/ui/meta-types/hooks/useArrayField';
import { MultiItemFieldInput } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldInput';
import { useArrayItemConfig } from '@/object-record/record-field/ui/meta-types/input/hooks/useArrayItemConfig';
import { arrayFieldValueSchema } from '@/object-record/record-field/ui/validation-schemas/arrayFieldValueSchema';
import { useLingui } from '@lingui/react/macro';

export const ArrayFieldInput = () => {
  const { t } = useLingui();
  const { setDraftValue, draftValue, fieldDefinition } = useArrayField();
  const config = useArrayItemConfig();

  return (
    <MultiItemFieldInput
      items={Array.isArray(draftValue) ? draftValue : []}
      fieldName={fieldDefinition.metadata.fieldName}
      maxNumberOfValues={fieldDefinition.metadata.settings?.maxNumberOfValues}
      addButtonLabel={t`Add Item`}
      config={config}
      parseItems={(items) => arrayFieldValueSchema.safeParse(items).data}
      onDraftValueChange={setDraftValue}
    />
  );
};
