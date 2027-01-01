import { usePhonesField } from '@/object-record/record-field/ui/meta-types/hooks/usePhonesField';
import { MultiItemFieldInput } from '@/object-record/record-field/ui/meta-types/input/components/MultiItemFieldInput';
import { usePhonesItemConfig } from '@/object-record/record-field/ui/meta-types/input/hooks/usePhonesItemConfig';
import { createFieldValueFromPhones } from '@/object-record/record-field/ui/meta-types/input/utils/createFieldValueFromPhones';
import { createPhonesFromFieldValue } from '@/object-record/record-field/ui/meta-types/input/utils/phonesUtils';
import { phonesFieldValueSchema } from '@/object-record/record-field/ui/validation-schemas/phonesFieldValueSchema';
import { useLingui } from '@lingui/react/macro';
import { stripSimpleQuotesFromString } from '~/utils/string/stripSimpleQuotesFromString';

export const PhonesFieldInput = () => {
  const { t } = useLingui();
  const { setDraftValue, draftValue, fieldDefinition } = usePhonesField();
  const { fieldName, settings } = fieldDefinition.metadata;
  const config = usePhonesItemConfig({
    categories: settings?.categories,
    defaultCountry: stripSimpleQuotesFromString(
      fieldDefinition?.defaultValue?.primaryPhoneCountryCode,
    ),
  });

  return (
    <MultiItemFieldInput
      items={createPhonesFromFieldValue(draftValue)}
      fieldName={fieldName}
      maxNumberOfValues={settings?.maxNumberOfValues}
      addButtonLabel={t`Add Phone`}
      config={config}
      parseItems={(phones) =>
        phonesFieldValueSchema.safeParse(createFieldValueFromPhones(phones))
          .data
      }
      onDraftValueChange={setDraftValue}
    />
  );
};
