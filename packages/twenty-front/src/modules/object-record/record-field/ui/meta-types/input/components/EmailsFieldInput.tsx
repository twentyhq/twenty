import { useEmailsField } from '@/object-record/record-field/ui/meta-types/hooks/useEmailsField';
import { MultiItemFieldInput } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldInput';
import { useEmailsItemConfig } from '@/object-record/record-field/ui/meta-types/input/hooks/useEmailsItemConfig';
import { createEmailsFromFieldValue } from '@/object-record/record-field/ui/meta-types/input/utils/createEmailsFromFieldValue';
import { createFieldValueFromEmails } from '@/object-record/record-field/ui/meta-types/input/utils/createFieldValueFromEmails';
import { emailsFieldValueSchema } from '@/object-record/record-field/ui/validation-schemas/emailsFieldValueSchema';
import { useLingui } from '@lingui/react/macro';

export const EmailsFieldInput = () => {
  const { t } = useLingui();
  const { setDraftValue, draftValue, fieldDefinition } = useEmailsField();
  const { fieldName, settings } = fieldDefinition.metadata;
  const config = useEmailsItemConfig({ categories: settings?.categories });

  return (
    <MultiItemFieldInput
      items={createEmailsFromFieldValue(draftValue)}
      fieldName={fieldName}
      maxNumberOfValues={settings?.maxNumberOfValues}
      addButtonLabel={t`Add Email`}
      config={config}
      parseItems={(emails) =>
        emailsFieldValueSchema.safeParse(createFieldValueFromEmails(emails))
          .data
      }
      onDraftValueChange={setDraftValue}
    />
  );
};
